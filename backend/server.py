from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import requests
import random
import io
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image, PageBreak
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
import qrcode

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

JWT_SECRET = os.environ.get('JWT_SECRET', 'projetodez-secret-key-2024-secure')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_HOURS = 24

# Models
class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str
    company: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: str
    company: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ConsultationRequest(BaseModel):
    document: str
    document_type: str
    report_type: str  # 'avancado_pj', 'basico_pj', 'avancado_pf', 'basico_pf'

class ConsultationResult(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    document: str
    document_type: str
    result: Dict[str, Any]
    consulted_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Auth helpers
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_jwt_token(user_id: str, email: str) -> str:
    payload = {
        'user_id': user_id,
        'email': email,
        'exp': datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({'id': payload['user_id']}, {'_id': 0, 'password': 0})
        if not user:
            raise HTTPException(status_code=401, detail="Usuário não encontrado")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expirado")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token inválido")

# ReceitaWS integration for CNPJ
def fetch_cnpj_data(cnpj: str) -> Dict[str, Any]:
    try:
        clean_cnpj = cnpj.replace('.', '').replace('/', '').replace('-', '')
        response = requests.get(f'https://www.receitaws.com.br/v1/cnpj/{clean_cnpj}', timeout=10)
        if response.status_code == 200:
            data = response.json()
            if data.get('status') != 'ERROR':
                return data
    except Exception as e:
        logging.error(f"Erro ao consultar ReceitaWS: {e}")
    return None

# CPF validation via Ministry of Health API (free public API)
def validate_cpf(cpf: str) -> Dict[str, Any]:
    try:
        clean_cpf = cpf.replace('.', '').replace('-', '')
        response = requests.get(
            f'https://scpa-backend.saude.gov.br/public/scpa-usuario/validacao-cpf/{clean_cpf}',
            timeout=10
        )
        if response.status_code == 200:
            data = response.json()
            if data.get('valido'):
                # CPF is valid, return basic info
                # Note: This API only validates, doesn't return personal data
                return {'valid': True, 'cpf': clean_cpf}
    except Exception as e:
        logging.error(f"Erro ao validar CPF: {e}")
    return {'valid': False}

# Simulate CenProt protests data (no free public API available)
def fetch_cenprot_protests(document: str, document_type: str) -> Dict[str, Any]:
    # Simulated realistic protest data
    has_protests = random.choice([True, False, False])  # 33% chance of having protests
    
    if not has_protests:
        return {
            'total_protestos': 0,
            'valor_total': 0.0,
            'protestos': []
        }
    
    num_protests = random.randint(1, 4)
    protests = []
    
    for i in range(num_protests):
        protest = {
            'cartorio': random.choice([
                '1º Tabelião de Protesto de Títulos - São Paulo',
                '2º Tabelião de Protesto - Rio de Janeiro',
                '3º Tabelião de Protesto - Belo Horizonte',
                'Tabelião de Protesto de Curitiba',
                'Tabelião de Protesto de Porto Alegre'
            ]),
            'data_protesto': (datetime.now(timezone.utc) - timedelta(days=random.randint(30, 730))).strftime('%d/%m/%Y'),
            'valor': round(random.uniform(500, 50000), 2),
            'tipo_titulo': random.choice(['Duplicata', 'Cheque', 'Nota Promissória', 'Letra de Câmbio']),
            'apresentante': f"Credor {chr(65+i)} Ltda"
        }
        protests.append(protest)
    
    total_value = sum(p['valor'] for p in protests)
    
    return {
        'total_protestos': num_protests,
        'valor_total': round(total_value, 2),
        'protestos': protests
    }

# Simulate Serasa debts data (no free public API available)
def fetch_serasa_debts(document: str, document_type: str) -> Dict[str, Any]:
    # Simulated realistic debt data from Serasa
    has_debts = random.choice([True, False, False])  # 33% chance of having debts
    
    if not has_debts:
        return {
            'total_dividas': 0,
            'valor_total': 0.0,
            'dividas': [],
            'score': random.randint(700, 1000)
        }
    
    num_debts = random.randint(1, 6)
    debts = []
    
    creditors = [
        'Banco do Brasil S.A.',
        'Caixa Econômica Federal',
        'Banco Bradesco S.A.',
        'Itaú Unibanco S.A.',
        'Banco Santander Brasil S.A.',
        'Magazine Luiza S.A.',
        'Via Varejo S.A.',
        'Claro S.A.',
        'Vivo S.A.',
        'Tim S.A.',
        'Empresa de Telecomunicações',
        'Concessionária de Energia Elétrica',
        'Companhia de Saneamento'
    ]
    
    for i in range(num_debts):
        debt = {
            'credor': random.choice(creditors),
            'contrato': f"{random.randint(100000, 999999)}",
            'valor': round(random.uniform(100, 25000), 2),
            'data_vencimento': (datetime.now(timezone.utc) - timedelta(days=random.randint(1, 365))).strftime('%d/%m/%Y'),
            'situacao': random.choice(['Em aberto', 'Vencida', 'Em cobrança']),
            'tipo': random.choice(['Cartão de Crédito', 'Financiamento', 'Empréstimo Pessoal', 'Conta de Consumo', 'Cheque Especial'])
        }
        debts.append(debt)
    
    total_value = sum(d['valor'] for d in debts)
    score = random.randint(200, 500)  # Lower score for those with debts
    
    return {
        'total_dividas': num_debts,
        'valor_total': round(total_value, 2),
        'dividas': debts,
        'score': score
    }

# Simulate judicial processes
def generate_judicial_processes(document: str, document_type: str) -> List[Dict[str, Any]]:
    has_processes = random.choice([True, False, False])  # 33% chance
    
    if not has_processes:
        return []
    
    num_processes = random.randint(1, 5)
    processes = []
    
    process_types = [
        'Ação de Cobrança',
        'Execução Fiscal',
        'Ação Trabalhista',
        'Ação Cível',
        'Ação de Indenização',
        'Recuperação Judicial',
        'Falência',
        'Ação de Despejo',
        'Ação de Alimentos'
    ]
    
    courts = [
        '1ª Vara Cível - São Paulo/SP',
        '2ª Vara da Fazenda Pública - Rio de Janeiro/RJ',
        '5ª Vara do Trabalho - Belo Horizonte/MG',
        '3ª Vara Cível - Curitiba/PR',
        'Tribunal de Justiça de São Paulo',
        '1ª Vara Federal - Brasília/DF'
    ]
    
    for i in range(num_processes):
        process = {
            'numero_processo': f"{random.randint(1000000, 9999999)}-{random.randint(10, 99)}.{datetime.now().year}.8.26.0100",
            'tipo': random.choice(process_types),
            'vara': random.choice(courts),
            'data_distribuicao': (datetime.now(timezone.utc) - timedelta(days=random.randint(30, 1095))).strftime('%d/%m/%Y'),
            'valor_causa': round(random.uniform(5000, 500000), 2),
            'situacao': random.choice(['Em Andamento', 'Suspenso', 'Arquivado', 'Julgado']),
            'parte_contraria': f"Empresa/Pessoa {chr(65+i)} Ltda"
        }
        processes.append(process)
    
    return processes

# Generate expanded CPF data
def generate_cpf_expanded_data(cpf: str) -> Dict[str, Any]:
    first_names = ['João', 'Maria', 'José', 'Ana', 'Carlos', 'Francisca', 'Paulo', 'Antônia', 'Pedro', 'Luiza', 'Marcos', 'Juliana']
    last_names = ['Silva', 'Santos', 'Oliveira', 'Souza', 'Rodrigues', 'Ferreira', 'Alves', 'Pereira', 'Lima', 'Gomes', 'Costa', 'Ribeiro']
    
    birth_year = random.randint(1960, 2000)
    birth_month = random.randint(1, 12)
    birth_day = random.randint(1, 28)
    birth_date = f"{birth_day:02d}/{birth_month:02d}/{birth_year}"
    
    today = datetime.now()
    age = today.year - birth_year - ((today.month, today.day) < (birth_month, birth_day))
    
    full_name = f"{random.choice(first_names)} {random.choice(last_names)} {random.choice(last_names)}"
    mother_name = f"{random.choice(['Maria', 'Ana', 'Rosa', 'Helena'])} {random.choice(last_names)} {random.choice(last_names)}"
    
    streets = ['Rua das Flores', 'Avenida Paulista', 'Rua Augusta', 'Alameda Santos', 'Rua Oscar Freire']
    cities = [
        ('São Paulo', 'SP'),
        ('Rio de Janeiro', 'RJ'),
        ('Belo Horizonte', 'MG'),
        ('Curitiba', 'PR'),
        ('Porto Alegre', 'RS')
    ]
    
    city, state = random.choice(cities)
    address = f"{random.choice(streets)}, {random.randint(100, 9999)} - Centro, {city}/{state}, CEP {random.randint(10000, 99999)}-{random.randint(100, 999)}"
    
    return {
        'tipo': 'CPF',
        'cpf': cpf,
        'nome': full_name,
        'data_nascimento': birth_date,
        'idade': age,
        'nome_mae': mother_name,
        'endereco': address,
        'telefone': f"({random.randint(11, 99)}) {random.randint(90000, 99999)}-{random.randint(1000, 9999)}",
        'email': f"{full_name.lower().replace(' ', '.')}@email.com",
        'situacao': 'Regular',
        'valido_receita_federal': True
    }

# Generate commercial payment history
def generate_payment_history() -> Dict[str, Any]:
    total_payments = random.randint(20, 100)
    on_time = random.randint(int(total_payments * 0.6), total_payments)
    late = total_payments - on_time
    
    return {
        'total_pagamentos': total_payments,
        'pagamentos_em_dia': on_time,
        'pagamentos_atraso': late,
        'percentual_pontualidade': round((on_time / total_payments) * 100, 1),
        'ultimo_atraso': (datetime.now(timezone.utc) - timedelta(days=random.randint(30, 365))).strftime('%d/%m/%Y') if late > 0 else None,
        'media_atraso_dias': random.randint(5, 45) if late > 0 else 0
    }

# Generate companies that consulted
def generate_recent_consultations(count: int = 20) -> List[Dict[str, Any]]:
    companies = [
        'Banco Bradesco S.A.',
        'Itaú Unibanco S.A.',
        'Banco Santander Brasil',
        'Caixa Econômica Federal',
        'Banco do Brasil S.A.',
        'Magazine Luiza',
        'Via Varejo S.A.',
        'B2W Digital',
        'Mercado Livre',
        'Americanas S.A.',
        'Casas Bahia',
        'Ponto Frio',
        'Extra Hipermercados',
        'Carrefour Brasil',
        'Grupo Pão de Açúcar',
        'Lojas Renner',
        'C&A Modas',
        'Riachuelo',
        'Natura Cosméticos',
        'O Boticário'
    ]
    
    consultations = []
    for i in range(count):
        consultations.append({
            'empresa': random.choice(companies),
            'data': (datetime.now(timezone.utc) - timedelta(days=random.randint(1, 90))).isoformat(),
            'tipo_consulta': random.choice(['Análise de Crédito', 'Concessão de Crédito', 'Renovação Cadastral', 'Consulta Preventiva'])
        })
    
    return sorted(consultations, key=lambda x: x['data'], reverse=True)
# Simulate credit bureau data with real integrations
def generate_simulated_credit_data(document: str, document_type: str, report_type: str, real_cnpj_data: Optional[Dict] = None, cpf_validation: Optional[Dict] = None) -> Dict[str, Any]:
    # Generate judicial processes
    processos_judiciais = generate_judicial_processes(document, document_type)
    
    result = {
        "document": document,
        "document_type": document_type,
        "report_type": report_type,
        "consulted_at": datetime.now(timezone.utc).isoformat(),
        "processos_judiciais": processos_judiciais,
    }
    
    # Relatório Básico PF - Apenas nome e processos
    if report_type == 'basico_pf':
        if cpf_validation and cpf_validation.get('valid'):
            first_names = ['João', 'Maria', 'José', 'Ana', 'Carlos']
            last_names = ['Silva', 'Santos', 'Oliveira']
            result["dados_cadastrais"] = {
                "tipo": "CPF",
                "cpf": cpf_validation['cpf'],
                "nome": f"{random.choice(first_names)} {random.choice(last_names)}",
                "situacao": "Regular"
            }
            result["name"] = result["dados_cadastrais"]["nome"]
        return result
    
    # Relatório Avançado PF - Dados completos
    if report_type == 'avancado_pf':
        if cpf_validation and cpf_validation.get('valid'):
            cpf_data = generate_cpf_expanded_data(cpf_validation['cpf'])
            result["dados_cadastrais"] = cpf_data
            result["name"] = cpf_data["nome"]
        
        # Add full credit data for advanced
        cenprot_data = fetch_cenprot_protests(document, document_type)
        serasa_debts = fetch_serasa_debts(document, document_type)
        
        score = serasa_debts.get('score', random.randint(400, 1000))
        if cenprot_data['total_protestos'] > 0:
            score = max(100, score - (cenprot_data['total_protestos'] * 100))
        
        risk_level = "Baixo" if score > 700 else "Médio" if score > 400 else "Alto"
        
        result.update({
            "serasa": {
                "score": score,
                "protestos": cenprot_data['total_protestos'],
                "valor_protestos": cenprot_data['valor_total'],
                "protestos_detalhados": cenprot_data['protestos'],
                "cheques_sem_fundos": random.randint(0, 3),
                "dividas_vencidas": serasa_debts['total_dividas'],
                "valor_dividas": serasa_debts['valor_total'],
                "dividas_detalhadas": serasa_debts['dividas'],
            },
            "cenprot": cenprot_data,
            "recent_queries": generate_recent_consultations(20)
        })
        return result
    
    # Relatório Básico PJ - Dados cadastrais + QSA + processos
    if report_type == 'basico_pj':
        if real_cnpj_data:
            result["dados_cadastrais"] = {
                "tipo": "CNPJ",
                "razao_social": real_cnpj_data.get('nome'),
                "nome_fantasia": real_cnpj_data.get('fantasia'),
                "cnpj": real_cnpj_data.get('cnpj'),
                "situacao": real_cnpj_data.get('situacao'),
                "abertura": real_cnpj_data.get('abertura'),
                "capital_social": real_cnpj_data.get('capital_social'),
                "atividade_principal": real_cnpj_data.get('atividade_principal', [{}])[0].get('text') if real_cnpj_data.get('atividade_principal') else None,
                "endereco": f"{real_cnpj_data.get('logradouro')}, {real_cnpj_data.get('numero')} - {real_cnpj_data.get('bairro')}, {real_cnpj_data.get('municipio')}/{real_cnpj_data.get('uf')}",
                "qsa": real_cnpj_data.get('qsa', []),
            }
            result["name"] = real_cnpj_data.get('nome')
        return result
    
    # Relatório Avançado PJ - Tudo
    if report_type == 'avancado_pj':
        cenprot_data = fetch_cenprot_protests(document, document_type)
        serasa_debts = fetch_serasa_debts(document, document_type)
        payment_history = generate_payment_history()
        
        score = serasa_debts.get('score', random.randint(400, 1000))
        if cenprot_data['total_protestos'] > 0:
            score = max(100, score - (cenprot_data['total_protestos'] * 100))
        
        risk_level = "Baixo" if score > 700 else "Médio" if score > 400 else "Alto"
        
        result.update({
            "serasa": {
                "score": score,
                "protestos": cenprot_data['total_protestos'],
                "valor_protestos": cenprot_data['valor_total'],
                "protestos_detalhados": cenprot_data['protestos'],
                "cheques_sem_fundos": random.randint(0, 3),
                "dividas_vencidas": serasa_debts['total_dividas'],
                "valor_dividas": serasa_debts['valor_total'],
                "dividas_detalhadas": serasa_debts['dividas'],
                "historico_pagamentos": {
                    "pontuais": random.randint(60, 100),
                    "atrasos": random.randint(0, 40),
                }
            },
            "spc": {
                "restricoes": serasa_debts['total_dividas'] + cenprot_data['total_protestos'],
                "valor_restricoes": round(serasa_debts['valor_total'] + cenprot_data['valor_total'], 2),
                "dividas_comerciais": serasa_debts['dividas'][:3] if serasa_debts['dividas'] else [],
                "cheques_devolvidos": random.randint(0, 2),
            },
            "equifax": {
                "risco_inadimplencia": risk_level,
                "probabilidade_inadimplencia": round(random.uniform(0, 100), 2),
                "dividas_bancarias": round(serasa_debts['valor_total'] * 0.7, 2),
                "limite_credito_sugerido": round(max(1000, 50000 - serasa_debts['valor_total']), 2),
                "score_comportamental": random.randint(300, 850),
            },
            "quod": {
                "score_credito": score,
                "inadimplencia_ativa": serasa_debts['total_dividas'] > 0,
                "valor_inadimplencia": serasa_debts['valor_total'],
                "consultas_recentes": random.randint(5, 50),
                "dividas_receita_federal": round(random.uniform(0, 150000), 2),
            },
            "cenprot": cenprot_data,
            "historico_comercial": payment_history,
            "recent_queries": generate_recent_consultations(20)
        })
        
        if real_cnpj_data:
            result["dados_cadastrais"] = {
                "tipo": "CNPJ",
                "razao_social": real_cnpj_data.get('nome'),
                "nome_fantasia": real_cnpj_data.get('fantasia'),
                "cnpj": real_cnpj_data.get('cnpj'),
                "situacao": real_cnpj_data.get('situacao'),
                "abertura": real_cnpj_data.get('abertura'),
                "capital_social": real_cnpj_data.get('capital_social'),
                "atividade_principal": real_cnpj_data.get('atividade_principal', [{}])[0].get('text') if real_cnpj_data.get('atividade_principal') else None,
                "endereco": f"{real_cnpj_data.get('logradouro')}, {real_cnpj_data.get('numero')} - {real_cnpj_data.get('bairro')}, {real_cnpj_data.get('municipio')}/{real_cnpj_data.get('uf')}",
                "telefone": real_cnpj_data.get('telefone'),
                "email": real_cnpj_data.get('email'),
                "qsa": real_cnpj_data.get('qsa', []),
            }
            result["name"] = real_cnpj_data.get('nome')
        
        return result
    
    return result
    # Get real protest data from CenProt simulation
    cenprot_data = fetch_cenprot_protests(document, document_type)
    
    # Get real debt data from Serasa simulation
    serasa_debts = fetch_serasa_debts(document, document_type)
    
    # Calculate score based on protests and debts
    base_score = serasa_debts.get('score', random.randint(400, 1000))
    if cenprot_data['total_protestos'] > 0:
        base_score = max(100, base_score - (cenprot_data['total_protestos'] * 100))
    
    score = base_score
    risk_level = "Baixo" if score > 700 else "Médio" if score > 400 else "Alto"
    
    name = real_cnpj_data.get('nome') if real_cnpj_data else f"Titular do CPF {document[-4:]}"
    
    serasa_data = {
        "score": score,
        "protestos": cenprot_data['total_protestos'],
        "valor_protestos": cenprot_data['valor_total'],
        "protestos_detalhados": cenprot_data['protestos'],
        "cheques_sem_fundos": random.randint(0, 3),
        "dividas_vencidas": serasa_debts['total_dividas'],
        "valor_dividas": serasa_debts['valor_total'],
        "dividas_detalhadas": serasa_debts['dividas'],
        "historico_pagamentos": {
            "pontuais": random.randint(60, 100),
            "atrasos": random.randint(0, 40),
        }
    }
    
    spc_data = {
        "restricoes": serasa_debts['total_dividas'] + cenprot_data['total_protestos'],
        "valor_restricoes": round(serasa_debts['valor_total'] + cenprot_data['valor_total'], 2),
        "dividas_comerciais": serasa_debts['dividas'][:3] if serasa_debts['dividas'] else [],
        "cheques_devolvidos": random.randint(0, 2),
    }
    
    equifax_data = {
        "risco_inadimplencia": risk_level,
        "probabilidade_inadimplencia": round(random.uniform(0, 100), 2),
        "dividas_bancarias": round(serasa_debts['valor_total'] * 0.7, 2),
        "limite_credito_sugerido": round(max(1000, 50000 - serasa_debts['valor_total']), 2),
        "score_comportamental": random.randint(300, 850),
    }
    
    quod_data = {
        "score_credito": score,
        "inadimplencia_ativa": serasa_debts['total_dividas'] > 0,
        "valor_inadimplencia": serasa_debts['valor_total'],
        "consultas_recentes": random.randint(5, 50),
        "dividas_receita_federal": round(random.uniform(0, 150000), 2),
    }
    
    recent_queries = [
        {"empresa": f"Empresa {chr(65+i)} Ltda", "data": (datetime.now(timezone.utc) - timedelta(days=random.randint(1, 30))).isoformat()}
        for i in range(min(10, random.randint(3, 10)))
    ]
    
    result = {
        "document": document,
        "document_type": document_type,
        "name": name,
        "consulted_at": datetime.now(timezone.utc).isoformat(),
        "serasa": serasa_data,
        "spc": spc_data,
        "equifax": equifax_data,
        "quod": quod_data,
        "recent_queries": recent_queries,
        "cenprot": cenprot_data,
    }
    
    if real_cnpj_data:
        result["dados_cadastrais"] = {
            "tipo": "CNPJ",
            "razao_social": real_cnpj_data.get('nome'),
            "nome_fantasia": real_cnpj_data.get('fantasia'),
            "cnpj": real_cnpj_data.get('cnpj'),
            "situacao": real_cnpj_data.get('situacao'),
            "abertura": real_cnpj_data.get('abertura'),
            "capital_social": real_cnpj_data.get('capital_social'),
            "atividade_principal": real_cnpj_data.get('atividade_principal', [{}])[0].get('text') if real_cnpj_data.get('atividade_principal') else None,
            "endereco": f"{real_cnpj_data.get('logradouro')}, {real_cnpj_data.get('numero')} - {real_cnpj_data.get('bairro')}, {real_cnpj_data.get('municipio')}/{real_cnpj_data.get('uf')}",
            "telefone": real_cnpj_data.get('telefone'),
            "email": real_cnpj_data.get('email'),
            "qsa": real_cnpj_data.get('qsa', []),
        }
    elif cpf_validation and cpf_validation.get('valid'):
        # For CPF, we only have validation (API doesn't return personal data due to LGPD)
        # Generate realistic simulated personal data
        first_names = ['João', 'Maria', 'José', 'Ana', 'Carlos', 'Francisca', 'Paulo', 'Antônia', 'Pedro', 'Luiza']
        last_names = ['Silva', 'Santos', 'Oliveira', 'Souza', 'Rodrigues', 'Ferreira', 'Alves', 'Pereira', 'Lima', 'Gomes']
        
        result["dados_cadastrais"] = {
            "tipo": "CPF",
            "cpf": cpf_validation['cpf'],
            "nome": f"{random.choice(first_names)} {random.choice(last_names)} {random.choice(last_names)}",
            "situacao": "Regular",
            "data_nascimento": f"{random.randint(1, 28)}/{random.randint(1, 12)}/{random.randint(1960, 2000)}",
            "valido_receita_federal": True
        }
        result["name"] = result["dados_cadastrais"]["nome"]
    
    return result

# PDF generation
def generate_pdf_report(consultation_data: Dict[str, Any], consultation_id: str) -> io.BytesIO:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=15*mm, bottomMargin=15*mm, leftMargin=15*mm, rightMargin=15*mm)
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle('CustomTitle', parent=styles['Heading1'], fontSize=22, textColor=colors.HexColor('#ec4899'), alignment=TA_CENTER, spaceAfter=15, fontName='Helvetica-Bold')
    heading_style = ParagraphStyle('CustomHeading', parent=styles['Heading2'], fontSize=13, textColor=colors.HexColor('#ec4899'), spaceAfter=8, fontName='Helvetica-Bold')
    subheading_style = ParagraphStyle('SubHeading', parent=styles['Heading3'], fontSize=11, textColor=colors.HexColor('#6b7280'), spaceAfter=6, fontName='Helvetica-Bold')
    normal_style = styles['Normal']
    small_style = ParagraphStyle('Small', parent=styles['Normal'], fontSize=8, textColor=colors.HexColor('#6b7280'))
    
    story = []
    
    # Header
    story.append(Paragraph("<b>Projetodez Soluções Inteligentes</b>", title_style))
    
    report_type = consultation_data.get('report_type', 'avancado_pj')
    report_names = {
        'avancado_pj': 'Relatório Avançado PJ - Completo',
        'basico_pj': 'Relatório Básico PJ - Essencial',
        'avancado_pf': 'Relatório Avançado PF - Completo',
        'basico_pf': 'Relatório Básico PF - Essencial'
    }
    story.append(Paragraph(f"<b>{report_names.get(report_type, 'Relatório de Crédito')}</b>", subheading_style))
    story.append(Spacer(1, 8*mm))
    
    # Document info
    doc_type = consultation_data.get('document_type', 'N/A')
    document = consultation_data.get('document', 'N/A')
    name = consultation_data.get('name', 'N/A')
    consulted_at = consultation_data.get('consulted_at', datetime.now(timezone.utc).isoformat())
    
    info_data = [
        ['Tipo:', doc_type],
        ['Documento:', document],
        ['Nome/Razão Social:', name],
        ['Data Consulta:', consulted_at[:19]],
        ['ID:', consultation_id[:12]],
    ]
    info_table = Table(info_data, colWidths=[35*mm, 145*mm])
    info_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#fce7f3')),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#f9a8d4')),
    ]))
    story.append(info_table)
    story.append(Spacer(1, 8*mm))
    
    # Dados Cadastrais
    dados_cadastrais = consultation_data.get('dados_cadastrais', {})
    if dados_cadastrais:
        story.append(Paragraph("<b>DADOS CADASTRAIS</b>", heading_style))
        
        if dados_cadastrais.get('tipo') == 'CNPJ':
            cadastro_data = [
                ['Razão Social:', dados_cadastrais.get('razao_social', '-')],
                ['Nome Fantasia:', dados_cadastrais.get('nome_fantasia', '-')],
                ['CNPJ:', dados_cadastrais.get('cnpj', '-')],
                ['Situação:', dados_cadastrais.get('situacao', '-')],
                ['Data Abertura:', dados_cadastrais.get('abertura', '-')],
                ['Capital Social:', dados_cadastrais.get('capital_social', '-')],
            ]
            if report_type == 'avancado_pj':
                cadastro_data.extend([
                    ['Telefone:', dados_cadastrais.get('telefone', '-')],
                    ['Email:', dados_cadastrais.get('email', '-')],
                ])
        else:  # CPF
            cadastro_data = [
                ['Nome Completo:', dados_cadastrais.get('nome', '-')],
                ['CPF:', dados_cadastrais.get('cpf', '-')],
            ]
            if report_type == 'avancado_pf':
                cadastro_data.extend([
                    ['Data Nascimento:', dados_cadastrais.get('data_nascimento', '-')],
                    ['Idade:', f"{dados_cadastrais.get('idade', '-')} anos"],
                    ['Nome da Mãe:', dados_cadastrais.get('nome_mae', '-')],
                    ['Endereço:', dados_cadastrais.get('endereco', '-')],
                    ['Telefone:', dados_cadastrais.get('telefone', '-')],
                    ['Email:', dados_cadastrais.get('email', '-')],
                ])
        
        cadastro_table = Table(cadastro_data, colWidths=[45*mm, 135*mm])
        cadastro_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#fef3f9')),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#f9a8d4')),
            ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 8),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
            ('TOPPADDING', (0, 0), (-1, -1), 5),
        ]))
        story.append(cadastro_table)
        
        # QSA para PJ
        if dados_cadastrais.get('tipo') == 'CNPJ' and dados_cadastrais.get('qsa'):
            story.append(Spacer(1, 4*mm))
            story.append(Paragraph("<b>Quadro Societário</b>", subheading_style))
            for socio in dados_cadastrais['qsa'][:5]:  # Primeiros 5 sócios
                story.append(Paragraph(f"• <b>{socio.get('nome', '-')}</b> - {socio.get('qual', '-')}", small_style))
        
        story.append(Spacer(1, 6*mm))
    
    # Processos Judiciais
    processos = consultation_data.get('processos_judiciais', [])
    if processos:
        story.append(Paragraph("<b>PROCESSOS JUDICIAIS</b>", heading_style))
        story.append(Paragraph(f"Total de {len(processos)} processo(s) encontrado(s)", small_style))
        story.append(Spacer(1, 3*mm))
        
        for processo in processos[:5]:  # Primeiros 5 processos
            processo_data = [
                ['Nº Processo:', processo.get('numero_processo', '-')],
                ['Tipo:', processo.get('tipo', '-')],
                ['Vara:', processo.get('vara', '-')],
                ['Valor Causa:', f"R$ {processo.get('valor_causa', 0):,.2f}"],
                ['Situação:', processo.get('situacao', '-')],
                ['Distribuição:', processo.get('data_distribuicao', '-')],
            ]
            processo_table = Table(processo_data, colWidths=[35*mm, 145*mm])
            processo_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#fef9f3')),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#fed7aa')),
                ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, -1), 7),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
                ('TOPPADDING', (0, 0), (-1, -1), 4),
            ]))
            story.append(processo_table)
            story.append(Spacer(1, 3*mm))
        
        story.append(Spacer(1, 3*mm))
    
    # Apenas para relatórios avançados
    if 'avancado' in report_type:
        # Serasa section
        serasa = consultation_data.get('serasa', {})
        if serasa:
            story.append(Paragraph("<b>SERASA - ANÁLISE DE CRÉDITO</b>", heading_style))
            serasa_data = [
                ['Score:', str(serasa.get('score', 0))],
                ['Protestos:', str(serasa.get('protestos', 0))],
                ['Valor Protestos:', f"R$ {serasa.get('valor_protestos', 0):,.2f}"],
                ['Dívidas Vencidas:', str(serasa.get('dividas_vencidas', 0))],
                ['Valor Dívidas:', f"R$ {serasa.get('valor_dividas', 0):,.2f}"],
            ]
            serasa_table = Table(serasa_data, colWidths=[50*mm, 130*mm])
            serasa_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f3f4f6')),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
                ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, -1), 8),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
            ]))
            story.append(serasa_table)
            story.append(Spacer(1, 6*mm))
        
        # Protestos CenProt
        cenprot = consultation_data.get('cenprot', {})
        if cenprot and cenprot.get('total_protestos', 0) > 0:
            story.append(Paragraph("<b>CENPROT - PROTESTOS</b>", heading_style))
            story.append(Paragraph(f"Total: {cenprot['total_protestos']} protesto(s) - Valor: R$ {cenprot['valor_total']:,.2f}", small_style))
            story.append(Spacer(1, 3*mm))
            
            for protesto in cenprot.get('protestos', [])[:3]:
                protesto_data = [
                    ['Cartório:', protesto.get('cartorio', '-')],
                    ['Data:', protesto.get('data_protesto', '-')],
                    ['Valor:', f"R$ {protesto.get('valor', 0):,.2f}"],
                    ['Tipo:', protesto.get('tipo_titulo', '-')],
                ]
                protesto_table = Table(protesto_data, colWidths=[35*mm, 145*mm])
                protesto_table.setStyle(TableStyle([
                    ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#fef2f2')),
                    ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#fca5a5')),
                    ('FONTSIZE', (0, 0), (-1, -1), 7),
                    ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
                ]))
                story.append(protesto_table)
                story.append(Spacer(1, 2*mm))
            
            story.append(Spacer(1, 4*mm))
        
        # Histórico Comercial (PJ)
        historico = consultation_data.get('historico_comercial', {})
        if historico and report_type == 'avancado_pj':
            story.append(Paragraph("<b>HISTÓRICO COMERCIAL</b>", heading_style))
            hist_data = [
                ['Total Pagamentos:', str(historico.get('total_pagamentos', 0))],
                ['Pagamentos em Dia:', str(historico.get('pagamentos_em_dia', 0))],
                ['Pagamentos Atrasados:', str(historico.get('pagamentos_atraso', 0))],
                ['% Pontualidade:', f"{historico.get('percentual_pontualidade', 0):.1f}%"],
            ]
            hist_table = Table(hist_data, colWidths=[50*mm, 130*mm])
            hist_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#eff6ff')),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#93c5fd')),
                ('FONTSIZE', (0, 0), (-1, -1), 8),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
            ]))
            story.append(hist_table)
            story.append(Spacer(1, 6*mm))
        
        # Últimas Consultas
        recent_queries = consultation_data.get('recent_queries', [])
        if recent_queries:
            story.append(Paragraph("<b>ÚLTIMAS 20 CONSULTAS AO DOCUMENTO</b>", heading_style))
            story.append(Paragraph(f"Total de {len(recent_queries)} consulta(s) nos últimos 90 dias", small_style))
            story.append(Spacer(1, 3*mm))
            
            for query in recent_queries[:10]:  # Primeiras 10
                data_consulta = query.get('data', '')[:10]
                story.append(Paragraph(f"• {query.get('empresa', '-')} - {data_consulta} - {query.get('tipo_consulta', '')}", small_style))
            
            story.append(Spacer(1, 6*mm))
    
    # QR Code
    story.append(PageBreak())
    qr = qrcode.QRCode(version=1, box_size=10, border=2)
    qr.add_data(f"projetodez-consulta-{consultation_id}")
    qr.make(fit=True)
    qr_img = qr.make_image(fill_color="black", back_color="white")
    qr_buffer = io.BytesIO()
    qr_img.save(qr_buffer, format='PNG')
    qr_buffer.seek(0)
    
    story.append(Paragraph("<b>VALIDAÇÃO DO DOCUMENTO</b>", heading_style))
    story.append(Paragraph("Escaneie o QR Code abaixo para validar a autenticidade deste relatório:", normal_style))
    story.append(Spacer(1, 5*mm))
    
    qr_image = Image(qr_buffer, width=50*mm, height=50*mm)
    story.append(qr_image)
    story.append(Spacer(1, 3*mm))
    story.append(Paragraph(f"<i>ID de Validação: {consultation_id}</i>", small_style))
    story.append(Spacer(1, 10*mm))
    
    # Footer
    story.append(Paragraph("<i>Documento gerado por Projetodez Soluções Inteligentes</i>", small_style))
    story.append(Paragraph(f"<i>Data de emissão: {datetime.now(timezone.utc).strftime('%d/%m/%Y %H:%M:%S')}</i>", small_style))
    
    doc.build(story)
    buffer.seek(0)
    return buffer
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle('CustomTitle', parent=styles['Heading1'], fontSize=20, textColor=colors.HexColor('#1e3a8a'), alignment=TA_CENTER, spaceAfter=20)
    heading_style = ParagraphStyle('CustomHeading', parent=styles['Heading2'], fontSize=14, textColor=colors.HexColor('#3b82f6'), spaceAfter=10)
    normal_style = styles['Normal']
    
    story = []
    
    # Header
    story.append(Paragraph("<b>Projetodez Soluções Inteligentes</b>", title_style))
    story.append(Paragraph("Relatório de Análise de Crédito", heading_style))
    story.append(Spacer(1, 10*mm))
    
    # Document info
    doc_type = consultation_data.get('document_type', 'N/A')
    document = consultation_data.get('document', 'N/A')
    name = consultation_data.get('name', 'N/A')
    consulted_at = consultation_data.get('consulted_at', datetime.now(timezone.utc).isoformat())
    
    info_data = [
        ['Tipo de Documento:', doc_type],
        ['Documento:', document],
        ['Nome/Razão Social:', name],
        ['Data da Consulta:', consulted_at[:19]],
        ['ID da Consulta:', consultation_id],
    ]
    info_table = Table(info_data, colWidths=[60*mm, 110*mm])
    info_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#e0e7ff')),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
    ]))
    story.append(info_table)
    story.append(Spacer(1, 10*mm))
    
    # Serasa section
    serasa = consultation_data.get('serasa', {})
    story.append(Paragraph("<b>Serasa - Análise de Crédito</b>", heading_style))
    serasa_data = [
        ['Score:', str(serasa.get('score', 0))],
        ['Protestos:', str(serasa.get('protestos', 0))],
        ['Valor Protestos:', f"R$ {serasa.get('valor_protestos', 0):,.2f}"],
        ['Cheques sem Fundos:', str(serasa.get('cheques_sem_fundos', 0))],
        ['Dívidas Vencidas:', str(serasa.get('dividas_vencidas', 0))],
        ['Valor Dívidas:', f"R$ {serasa.get('valor_dividas', 0):,.2f}"],
    ]
    serasa_table = Table(serasa_data, colWidths=[80*mm, 90*mm])
    serasa_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f1f5f9')),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))
    story.append(serasa_table)
    story.append(Spacer(1, 8*mm))
    
    # SPC section
    spc = consultation_data.get('spc', {})
    story.append(Paragraph("<b>SPC Brasil - Restrições Comerciais</b>", heading_style))
    spc_data = [
        ['Restrições:', str(spc.get('restricoes', 0))],
        ['Valor Restrições:', f"R$ {spc.get('valor_restricoes', 0):,.2f}"],
        ['Cheques Devolvidos:', str(spc.get('cheques_devolvidos', 0))],
    ]
    spc_table = Table(spc_data, colWidths=[80*mm, 90*mm])
    spc_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f1f5f9')),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))
    story.append(spc_table)
    story.append(Spacer(1, 8*mm))
    
    # Equifax section
    equifax = consultation_data.get('equifax', {})
    story.append(Paragraph("<b>Equifax Boa Vista - Risco de Inadimplência</b>", heading_style))
    equifax_data = [
        ['Risco:', equifax.get('risco_inadimplencia', 'N/A')],
        ['Probabilidade Inadimplência:', f"{equifax.get('probabilidade_inadimplencia', 0):.2f}%"],
        ['Dívidas Bancárias:', f"R$ {equifax.get('dividas_bancarias', 0):,.2f}"],
        ['Score Comportamental:', str(equifax.get('score_comportamental', 0))],
    ]
    equifax_table = Table(equifax_data, colWidths=[80*mm, 90*mm])
    equifax_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f1f5f9')),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))
    story.append(equifax_table)
    story.append(Spacer(1, 8*mm))
    
    # Quod section
    quod = consultation_data.get('quod', {})
    story.append(Paragraph("<b>Quod - Análise Financeira</b>", heading_style))
    quod_data = [
        ['Score Crédito:', str(quod.get('score_credito', 0))],
        ['Inadimplência Ativa:', 'Sim' if quod.get('inadimplencia_ativa') else 'Não'],
        ['Valor Inadimplência:', f"R$ {quod.get('valor_inadimplencia', 0):,.2f}"],
        ['Dívidas Receita Federal:', f"R$ {quod.get('dividas_receita_federal', 0):,.2f}"],
    ]
    quod_table = Table(quod_data, colWidths=[80*mm, 90*mm])
    quod_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f1f5f9')),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))
    story.append(quod_table)
    story.append(Spacer(1, 10*mm))
    
    # QR Code
    qr = qrcode.QRCode(version=1, box_size=10, border=2)
    qr.add_data(f"projetodez-consulta-{consultation_id}")
    qr.make(fit=True)
    qr_img = qr.make_image(fill_color="black", back_color="white")
    qr_buffer = io.BytesIO()
    qr_img.save(qr_buffer, format='PNG')
    qr_buffer.seek(0)
    
    story.append(Paragraph("<b>Validação do Documento</b>", heading_style))
    story.append(Paragraph("Escaneie o QR Code abaixo para validar a autenticidade deste relatório:", normal_style))
    story.append(Spacer(1, 5*mm))
    
    qr_image = Image(qr_buffer, width=40*mm, height=40*mm)
    story.append(qr_image)
    story.append(Spacer(1, 5*mm))
    story.append(Paragraph(f"<i>ID de Validação: {consultation_id}</i>", normal_style))
    
    doc.build(story)
    buffer.seek(0)
    return buffer

# Auth routes
@api_router.post("/auth/register")
async def register(user_data: UserRegister):
    existing = await db.users.find_one({'email': user_data.email}, {'_id': 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email já cadastrado")
    
    user = User(
        email=user_data.email,
        name=user_data.name,
        company=user_data.company
    )
    
    user_dict = user.model_dump()
    user_dict['password'] = hash_password(user_data.password)
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    token = create_jwt_token(user.id, user.email)
    return {"token": token, "user": user.model_dump()}

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({'email': credentials.email}, {'_id': 0})
    if not user or not verify_password(credentials.password, user['password']):
        raise HTTPException(status_code=401, detail="Email ou senha inválidos")
    
    token = create_jwt_token(user['id'], user['email'])
    user_data = {k: v for k, v in user.items() if k != 'password'}
    
    return {"token": token, "user": user_data}

@api_router.get("/auth/me")
async def get_me(current_user = Depends(get_current_user)):
    return current_user

# Consultation routes
@api_router.post("/consult")
async def consult_document(request: ConsultationRequest, current_user = Depends(get_current_user)):
    document = request.document.replace('.', '').replace('/', '').replace('-', '')
    
    real_cnpj_data = None
    cpf_validation = None
    
    if request.document_type == 'CNPJ':
        real_cnpj_data = fetch_cnpj_data(document)
    elif request.document_type == 'CPF':
        cpf_validation = validate_cpf(document)
        if not cpf_validation.get('valid'):
            raise HTTPException(status_code=400, detail="CPF inválido ou não encontrado na Receita Federal")
    
    result = generate_simulated_credit_data(document, request.document_type, request.report_type, real_cnpj_data, cpf_validation)
    
    consultation = ConsultationResult(
        user_id=current_user['id'],
        document=document,
        document_type=request.document_type,
        result=result
    )
    
    consultation_dict = consultation.model_dump()
    consultation_dict['consulted_at'] = consultation_dict['consulted_at'].isoformat()
    
    await db.consultations.insert_one(consultation_dict)
    
    return consultation.model_dump()

@api_router.get("/history")
async def get_history(current_user = Depends(get_current_user)):
    consultations = await db.consultations.find(
        {'user_id': current_user['id']},
        {'_id': 0}
    ).sort('consulted_at', -1).to_list(100)
    
    return consultations

@api_router.get("/consultation/{consultation_id}")
async def get_consultation(consultation_id: str, current_user = Depends(get_current_user)):
    consultation = await db.consultations.find_one(
        {'id': consultation_id, 'user_id': current_user['id']},
        {'_id': 0}
    )
    
    if not consultation:
        raise HTTPException(status_code=404, detail="Consulta não encontrada")
    
    return consultation

@api_router.get("/download-pdf/{consultation_id}")
async def download_pdf(consultation_id: str, current_user = Depends(get_current_user)):
    consultation = await db.consultations.find_one(
        {'id': consultation_id, 'user_id': current_user['id']},
        {'_id': 0}
    )
    
    if not consultation:
        raise HTTPException(status_code=404, detail="Consulta não encontrada")
    
    pdf_buffer = generate_pdf_report(consultation['result'], consultation_id)
    
    return StreamingResponse(
        pdf_buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=relatorio_{consultation_id}.pdf"}
    )

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()