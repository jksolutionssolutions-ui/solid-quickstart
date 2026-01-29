import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Download, CheckCircle2, AlertTriangle, XCircle, TrendingUp, TrendingDown, QrCode, Building2, Users, FileText } from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import axios from "axios";
import { useToast } from "@/hooks/use-toast";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ConsultationResult = ({ data }) => {
  const { toast } = useToast();
  const result = data.result;

  const handleDownloadPDF = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `${API}/download-pdf/${data.id}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          responseType: 'blob'
        }
      );
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `relatorio_${data.id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast({
        title: "PDF baixado com sucesso",
        description: "O relatório foi salvo no seu computador",
      });
    } catch (error) {
      toast({
        title: "Erro ao baixar PDF",
        description: "Tente novamente mais tarde",
        variant: "destructive",
      });
    }
  };

  const getScoreColor = (score) => {
    if (score >= 700) return "text-emerald-500";
    if (score >= 400) return "text-amber-500";
    return "text-rose-500";
  };

  const getScoreExplanation = (score) => {
    if (score >= 800) {
      return "Excelente! Score muito alto indica histórico de crédito impecável, com pagamentos sempre em dia e baixo índice de consultas. Possui alta probabilidade de aprovação de crédito com as melhores taxas do mercado.";
    } else if (score >= 700) {
      return "Bom! Score acima da média indica bom histórico de crédito, com poucos atrasos e gestão financeira adequada. Tem boa probabilidade de aprovação de crédito com taxas competitivas.";
    } else if (score >= 500) {
      return "Regular. Score médio indica histórico com alguns atrasos ou restrições. Pode haver dificuldade em obter crédito ou enfrentar taxas mais altas. Recomenda-se regularizar pendências.";
    } else if (score >= 300) {
      return "Baixo. Score abaixo da média indica histórico com várias restrições, atrasos frequentes ou dívidas não pagas. Alta probabilidade de negativa de crédito. É fundamental regularizar todas as pendências.";
    } else {
      return "Muito Baixo. Score crítico indica sérios problemas de crédito, com múltiplas restrições ativas, protestos e dívidas. Crédito praticamente inacessível. Necessário plano urgente de regularização financeira.";
    }
  };

  const getRiskExplanation = (risk) => {
    if (risk === "Baixo") {
      return "Risco de inadimplência baixo. O histórico de crédito demonstra comportamento financeiro responsável, com pagamentos em dia e baixo nível de endividamento. Perfil ideal para concessão de crédito.";
    } else if (risk === "Médio") {
      return "Risco de inadimplência moderado. O histórico apresenta alguns atrasos ou restrições pontuais. Recomenda-se análise mais detalhada antes da concessão de crédito e possível exigência de garantias adicionais.";
    } else {
      return "Risco de inadimplência alto. O histórico apresenta múltiplas restrições, atrasos frequentes e/ou dívidas não pagas. Alto risco para concessão de crédito. Recomenda-se negativa ou exigência de garantias robustas.";
    }
  };

  const getRiskBadge = (risk) => {
    const colors = {
      "Baixo": "bg-emerald-950 text-emerald-400 border-emerald-800",
      "Médio": "bg-amber-950 text-amber-400 border-amber-800",
      "Alto": "bg-rose-950 text-rose-400 border-rose-800"
    };
    return colors[risk] || colors["Médio"];
  };

  return (
    <div className="space-y-6" data-testid="consultation-result">
      {/* Header with download button */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-xl border-2 border-pink-100 shadow-soft">
        <div>
          <h2 className="font-heading text-4xl font-bold text-gray-800 mb-3">
            Relatório de Crédito Completo
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-pink-50 border border-pink-200">
              <FileText className="w-4 h-4 text-pink-600" />
              <span className="font-mono font-semibold text-gray-800">{result.document_type}: {result.document}</span>
            </span>
            <span className="text-gray-400">•</span>
            <span className="text-gray-600">{new Date(result.consulted_at).toLocaleString('pt-BR')}</span>
          </div>
        </div>
        <Button
          onClick={handleDownloadPDF}
          className="btn-pink h-12 px-6 rounded-lg"
          data-testid="download-pdf-button"
        >
          <Download className="w-5 h-5 mr-2" />
          Baixar PDF
        </Button>
      </div>

      {/* Dados Cadastrais - Destaque Principal */}
      {result.dados_cadastrais && (
        <div className="crednet-report">
          <div className="crednet-section-header">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-pink-600" />
              <h3 className="font-heading text-lg font-bold text-gray-800">
                {result.dados_cadastrais.tipo === 'CNPJ' ? 'Dados Cadastrais da Empresa' : 'Dados Cadastrais do Titular'}
              </h3>
            </div>
          </div>

          {result.dados_cadastrais.tipo === 'CNPJ' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Razão Social</label>
                  <p className="text-lg font-bold text-gray-800 mt-1">{result.dados_cadastrais.razao_social}</p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Nome Fantasia</label>
                  <p className="text-base text-gray-700 mt-1">{result.dados_cadastrais.nome_fantasia || '-'}</p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">CNPJ</label>
                  <p className="text-base font-mono font-semibold text-gray-800 mt-1">{result.dados_cadastrais.cnpj}</p>
                </div>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Situação Cadastral</label>
                  <p className="mt-1">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold info-badge-success">
                      {result.dados_cadastrais.situacao}
                    </span>
                  </p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Data de Abertura / Fundação</label>
                  <p className="text-base text-gray-700 mt-1">{result.dados_cadastrais.abertura}</p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Capital Social</label>
                  <p className="text-base font-semibold text-gray-800 mt-1">{result.dados_cadastrais.capital_social}</p>
                </div>
              </div>

              <div className="md:col-span-2 pt-4 border-t border-pink-100">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Atividade Principal</label>
                <p className="text-base text-gray-700 mt-2">{result.dados_cadastrais.atividade_principal || '-'}</p>
              </div>

              <div className="md:col-span-2 pt-4 border-t border-pink-100">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Endereço</label>
                <p className="text-base text-gray-700 mt-2">{result.dados_cadastrais.endereco}</p>
              </div>

              {result.dados_cadastrais.telefone && (
                <div>
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Telefone</label>
                  <p className="text-base text-gray-700 mt-1">{result.dados_cadastrais.telefone}</p>
                </div>
              )}

              {result.dados_cadastrais.email && (
                <div>
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Email</label>
                  <p className="text-base text-gray-700 mt-1">{result.dados_cadastrais.email}</p>
                </div>
              )}
            </div>
          ) : (
            // CPF Data
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Nome Completo</label>
                <p className="text-lg font-bold text-gray-800 mt-1">{result.dados_cadastrais.nome}</p>
              </div>
              
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">CPF</label>
                <p className="text-base font-mono font-semibold text-gray-800 mt-1">
                  {result.dados_cadastrais.cpf?.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')}
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Data de Nascimento</label>
                <p className="text-base text-gray-700 mt-1">{result.dados_cadastrais.data_nascimento}</p>
              </div>

              <div className="md:col-span-3">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Situação Cadastral</label>
                <p className="mt-1">
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold info-badge-success">
                    <CheckCircle2 className="w-4 h-4 mr-1" />
                    {result.dados_cadastrais.situacao} - Validado pela Receita Federal
                  </span>
                </p>
              </div>
            </div>
          )}

          <div className="mt-6 p-4 rounded-lg bg-blue-50 border border-blue-200">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-blue-900">
                <strong className="font-semibold">Dados Oficiais:</strong> Informações obtidas diretamente da{' '}
                {result.dados_cadastrais.tipo === 'CNPJ' ? 'ReceitaWS (Receita Federal)' : 'base da Receita Federal via API do Ministério da Saúde'}.
                Última atualização: {new Date(result.consulted_at).toLocaleDateString('pt-BR')}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="metric-card metric-card-pink elegant-card" data-testid="score-card">
          <CardContent className="p-6">
            <div className="flex justify-between items-start mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Score Médio</span>
              <TrendingUp className="w-5 h-5 text-pink-500" />
            </div>
            <div className="crednet-score p-6 -mx-2">
              <div className="score-number">
                {result.serasa?.score || 0}
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-2 text-center">de 1000 pontos</p>
            
            <div className="mt-4 p-3 bg-pink-50 rounded-lg border border-pink-200">
              <p className="text-xs text-gray-700 leading-relaxed">
                <strong className="text-gray-800">Análise:</strong> {getScoreExplanation(result.serasa?.score || 0)}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="metric-card metric-card-blue elegant-card" data-testid="risk-card">
          <CardContent className="p-6">
            <div className="flex justify-between items-start mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Nível de Risco</span>
              <AlertTriangle className="w-5 h-5 text-blue-500" />
            </div>
            <div className="mt-4 text-center">
              <span className={`inline-block px-4 py-2 rounded-full text-base font-bold ${
                result.equifax?.risco_inadimplencia === 'Baixo' ? 'info-badge-success' :
                result.equifax?.risco_inadimplencia === 'Médio' ? 'info-badge-warning' :
                'info-badge-danger'
              }`}>
                {result.equifax?.risco_inadimplencia || "Médio"}
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-3 text-center">Classificação Equifax</p>
            
            <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-xs text-gray-700 leading-relaxed">
                <strong className="text-gray-800">Análise:</strong> {getRiskExplanation(result.equifax?.risco_inadimplencia || "Médio")}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="metric-card metric-card-green elegant-card" data-testid="debts-card">
          <CardContent className="p-6">
            <div className="flex justify-between items-start mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Dívidas Totais</span>
              <TrendingDown className="w-5 h-5 text-green-500" />
            </div>
            <div className="stat-value text-center mt-2 text-2xl">
              R$ {((result.serasa?.valor_dividas || 0) + (result.spc?.valor_restricoes || 0)).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-gray-500 mt-2 text-center">Serasa + SPC</p>
            
            <div className="mt-4 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-600">Serasa:</span>
                <span className="font-semibold text-gray-800">R$ {(result.serasa?.valor_dividas || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-600">SPC:</span>
                <span className="font-semibold text-gray-800">R$ {(result.spc?.valor_restricoes || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between items-center text-xs pt-2 border-t border-gray-200">
                <span className="text-gray-600">Dívidas ativas:</span>
                <span className="font-semibold text-rose-600">{(result.serasa?.dividas_vencidas || 0) + (result.spc?.restricoes || 0)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs for each bureau */}
      <Tabs defaultValue="serasa" className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-8 gap-2 bg-gradient-to-r from-purple-900/50 to-blue-900/50 p-2 rounded-lg backdrop-blur-lg border border-purple-500/30" data-testid="bureau-tabs">
          <TabsTrigger value="serasa" data-testid="serasa-tab" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-purple-700 data-[state=active]:text-white font-semibold">Serasa</TabsTrigger>
          <TabsTrigger value="spc" data-testid="spc-tab" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-blue-700 data-[state=active]:text-white font-semibold">SPC Brasil</TabsTrigger>
          <TabsTrigger value="equifax" data-testid="equifax-tab" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-green-600 data-[state=active]:to-green-700 data-[state=active]:text-white font-semibold">Equifax</TabsTrigger>
          <TabsTrigger value="quod" data-testid="quod-tab" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-orange-600 data-[state=active]:to-orange-700 data-[state=active]:text-white font-semibold">Quod</TabsTrigger>
          <TabsTrigger value="cenprot" data-testid="cenprot-tab" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-red-600 data-[state=active]:to-red-700 data-[state=active]:text-white font-semibold">CenProt</TabsTrigger>
          <TabsTrigger value="dividas" data-testid="debts-tab" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-600 data-[state=active]:to-pink-700 data-[state=active]:text-white font-semibold">Dívidas</TabsTrigger>
          <TabsTrigger value="cadastral" data-testid="cadastral-tab" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-indigo-600 data-[state=active]:to-indigo-700 data-[state=active]:text-white font-semibold">Cadastral</TabsTrigger>
          <TabsTrigger value="consultas" data-testid="queries-tab" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-teal-600 data-[state=active]:to-teal-700 data-[state=active]:text-white font-semibold">Consultas</TabsTrigger>
        </TabsList>

        {/* Serasa Tab */}
        <TabsContent value="serasa" className="mt-6">
          <Card className="border-slate-800 bg-slate-900/50 backdrop-blur-xl">
            <CardHeader>
              <CardTitle className="text-slate-50">Serasa - Análise de Crédito</CardTitle>
              <CardDescription>Informações sobre protestos, cheques e histórico de pagamentos</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700">
                  <div className="text-sm text-slate-400 mb-1">Score Serasa</div>
                  <div className={`text-3xl font-bold font-mono ${getScoreColor(result.serasa?.score || 0)}`}>
                    {result.serasa?.score || 0}
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700">
                  <div className="text-sm text-slate-400 mb-1">Protestos</div>
                  <div className="text-3xl font-bold text-slate-100">{result.serasa?.protestos || 0}</div>
                  <div className="text-xs text-slate-500 mt-1">R$ {(result.serasa?.valor_protestos || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
                </div>
                <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700">
                  <div className="text-sm text-slate-400 mb-1">Cheques sem Fundos</div>
                  <div className="text-3xl font-bold text-slate-100">{result.serasa?.cheques_sem_fundos || 0}</div>
                </div>
                <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700">
                  <div className="text-sm text-slate-400 mb-1">Dívidas Vencidas</div>
                  <div className="text-3xl font-bold text-slate-100">{result.serasa?.dividas_vencidas || 0}</div>
                  <div className="text-xs text-slate-500 mt-1">R$ {(result.serasa?.valor_dividas || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700">
                <h4 className="font-semibold text-slate-200 mb-3">Histórico de Pagamentos</h4>
                <div className="flex gap-8">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span className="text-sm text-slate-400">Pagamentos Pontuais</span>
                    </div>
                    <div className="text-2xl font-bold text-emerald-400">{result.serasa?.historico_pagamentos?.pontuais || 0}%</div>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <XCircle className="w-4 h-4 text-rose-400" />
                      <span className="text-sm text-slate-400">Atrasos</span>
                    </div>
                    <div className="text-2xl font-bold text-rose-400">{result.serasa?.historico_pagamentos?.atrasos || 0}%</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* SPC Tab */}
        <TabsContent value="spc" className="mt-6">
          <Card className="border-slate-800 bg-slate-900/50 backdrop-blur-xl">
            <CardHeader>
              <CardTitle className="text-slate-50">SPC Brasil - Restrições Comerciais</CardTitle>
              <CardDescription>Dívidas comerciais e cheques devolvidos</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700">
                  <div className="text-sm text-slate-400 mb-1">Restrições Ativas</div>
                  <div className="text-3xl font-bold text-slate-100">{result.spc?.restricoes || 0}</div>
                </div>
                <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700">
                  <div className="text-sm text-slate-400 mb-1">Valor Total</div>
                  <div className="text-2xl font-bold font-mono text-slate-100">
                    R$ {(result.spc?.valor_restricoes || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700">
                  <div className="text-sm text-slate-400 mb-1">Cheques Devolvidos</div>
                  <div className="text-3xl font-bold text-slate-100">{result.spc?.cheques_devolvidos || 0}</div>
                </div>
              </div>

              {result.spc?.dividas_comerciais && result.spc.dividas_comerciais.length > 0 && (
                <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700">
                  <h4 className="font-semibold text-slate-200 mb-3">Dívidas Comerciais</h4>
                  <div className="space-y-3">
                    {result.spc.dividas_comerciais.map((divida, idx) => (
                      <div key={idx} className="flex justify-between items-center p-3 bg-slate-900 rounded">
                        <div>
                          <div className="text-slate-200 font-medium">{divida.credor}</div>
                          <div className="text-xs text-slate-500">Vencimento: {new Date(divida.vencimento).toLocaleDateString('pt-BR')}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono font-semibold text-rose-400">
                            R$ {divida.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Equifax Tab */}
        <TabsContent value="equifax" className="mt-6">
          <Card className="border-slate-800 bg-slate-900/50 backdrop-blur-xl">
            <CardHeader>
              <CardTitle className="text-slate-50">Equifax Boa Vista - Risco de Inadimplência</CardTitle>
              <CardDescription>Análise comportamental e limite de crédito sugerido</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700">
                  <div className="text-sm text-slate-400 mb-1">Nível de Risco</div>
                  <span className={`inline-block px-3 py-1 rounded-full text-lg font-semibold border ${getRiskBadge(result.equifax?.risco_inadimplencia)}`}>
                    {result.equifax?.risco_inadimplencia || "Médio"}
                  </span>
                  <div className="text-sm text-slate-500 mt-2">
                    Probabilidade: {(result.equifax?.probabilidade_inadimplencia || 0).toFixed(2)}%
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700">
                  <div className="text-sm text-slate-400 mb-1">Score Comportamental</div>
                  <div className={`text-3xl font-bold font-mono ${getScoreColor(result.equifax?.score_comportamental || 0)}`}>
                    {result.equifax?.score_comportamental || 0}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">de 850 pontos</div>
                </div>
                <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700">
                  <div className="text-sm text-slate-400 mb-1">Dívidas Bancárias</div>
                  <div className="text-xl font-bold font-mono text-slate-100">
                    R$ {(result.equifax?.dividas_bancarias || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700">
                  <div className="text-sm text-slate-400 mb-1">Limite Sugerido</div>
                  <div className="text-xl font-bold font-mono text-emerald-400">
                    R$ {(result.equifax?.limite_credito_sugerido || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Quod Tab */}
        <TabsContent value="quod" className="mt-6">
          <Card className="border-slate-800 bg-slate-900/50 backdrop-blur-xl">
            <CardHeader>
              <CardTitle className="text-slate-50">Quod - Análise Financeira</CardTitle>
              <CardDescription>Inadimplência ativa e dívidas com Receita Federal</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700">
                  <div className="text-sm text-slate-400 mb-1">Score de Crédito</div>
                  <div className={`text-3xl font-bold font-mono ${getScoreColor(result.quod?.score_credito || 0)}`}>
                    {result.quod?.score_credito || 0}
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700">
                  <div className="text-sm text-slate-400 mb-1">Inadimplência Ativa</div>
                  <div className="flex items-center gap-2 mt-2">
                    {result.quod?.inadimplencia_ativa ? (
                      <>
                        <XCircle className="w-8 h-8 text-rose-500" />
                        <span className="text-xl font-semibold text-rose-400">Sim</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                        <span className="text-xl font-semibold text-emerald-400">Não</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700">
                  <div className="text-sm text-slate-400 mb-1">Valor Inadimplência</div>
                  <div className="text-xl font-bold font-mono text-slate-100">
                    R$ {(result.quod?.valor_inadimplencia || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700">
                  <div className="text-sm text-slate-400 mb-1">Consultas Recentes</div>
                  <div className="text-3xl font-bold text-slate-100">{result.quod?.consultas_recentes || 0}</div>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-rose-950/30 border border-rose-800/30">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-rose-400 mt-1" />
                  <div>
                    <h4 className="font-semibold text-rose-300 mb-1">Dívidas Receita Federal</h4>
                    <p className="text-2xl font-bold font-mono text-rose-400">
                      R$ {(result.quod?.dividas_receita_federal || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* CenProt Tab */}
        <TabsContent value="cenprot" className="mt-6">
          <Card className="border-red-800/50 bg-gradient-to-br from-red-950/30 to-slate-900/50 backdrop-blur-xl vibrant-card">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <AlertTriangle className="w-6 h-6 text-red-400" />
                CenProt - Central de Protestos
              </CardTitle>
              <CardDescription className="text-red-200">Protestos registrados em cartórios brasileiros</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-lg bg-red-900/30 border border-red-700/50 card-hover">
                  <div className="text-sm text-red-300 mb-1 font-semibold">Total de Protestos</div>
                  <div className="text-4xl font-bold text-red-400">{result.cenprot?.total_protestos || 0}</div>
                </div>
                <div className="p-4 rounded-lg bg-red-900/30 border border-red-700/50 card-hover col-span-2">
                  <div className="text-sm text-red-300 mb-1 font-semibold">Valor Total Protestado</div>
                  <div className="text-3xl font-bold font-mono text-red-400">
                    R$ {(result.cenprot?.valor_total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </div>
                </div>
              </div>

              {result.cenprot?.protestos && result.cenprot.protestos.length > 0 ? (
                <div className="space-y-3">
                  <h4 className="font-semibold text-white text-lg flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-red-400" />
                    Protestos Detalhados
                  </h4>
                  {result.cenprot.protestos.map((protesto, idx) => (
                    <div key={idx} className="p-4 rounded-lg bg-slate-800/50 border border-red-700/30 hover:border-red-600/50 transition-all">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <div className="font-semibold text-white text-lg">{protesto.cartorio}</div>
                          <div className="text-sm text-slate-400 mt-1">Apresentante: {protesto.apresentante}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono font-bold text-red-400 text-xl">
                            R$ {protesto.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </div>
                          <div className="text-xs text-slate-500 mt-1">{protesto.data_protesto}</div>
                        </div>
                      </div>
                      <div className="flex gap-3 mt-3">
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-red-900/50 text-red-300 border border-red-700/50">
                          {protesto.tipo_titulo}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 bg-green-950/20 rounded-lg border border-green-800/30">
                  <CheckCircle2 className="w-16 h-16 text-green-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-green-300 mb-2">Nenhum protesto encontrado</h3>
                  <p className="text-green-400/80">Não há registros de protestos para este documento</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Serasa Debts Tab */}
        <TabsContent value="dividas" className="mt-6">
          <Card className="border-pink-800/50 bg-gradient-to-br from-pink-950/30 to-slate-900/50 backdrop-blur-xl vibrant-card">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <XCircle className="w-6 h-6 text-pink-400" />
                Serasa - Dívidas e Pendências
              </CardTitle>
              <CardDescription className="text-pink-200">Dívidas registradas no sistema Serasa</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-lg bg-pink-900/30 border border-pink-700/50 card-hover">
                  <div className="text-sm text-pink-300 mb-1 font-semibold">Total de Dívidas</div>
                  <div className="text-4xl font-bold text-pink-400">{result.serasa?.dividas_vencidas || 0}</div>
                </div>
                <div className="p-4 rounded-lg bg-pink-900/30 border border-pink-700/50 card-hover col-span-2">
                  <div className="text-sm text-pink-300 mb-1 font-semibold">Valor Total em Aberto</div>
                  <div className="text-3xl font-bold font-mono text-pink-400">
                    R$ {(result.serasa?.valor_dividas || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </div>
                </div>
              </div>

              {result.serasa?.dividas_detalhadas && result.serasa.dividas_detalhadas.length > 0 ? (
                <div className="space-y-3">
                  <h4 className="font-semibold text-white text-lg flex items-center gap-2">
                    <XCircle className="w-5 h-5 text-pink-400" />
                    Dívidas Detalhadas
                  </h4>
                  {result.serasa.dividas_detalhadas.map((divida, idx) => (
                    <div key={idx} className="p-4 rounded-lg bg-slate-800/50 border border-pink-700/30 hover:border-pink-600/50 transition-all">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex-1">
                          <div className="font-semibold text-white text-lg">{divida.credor}</div>
                          <div className="text-sm text-slate-400 mt-1">Contrato: {divida.contrato}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono font-bold text-pink-400 text-xl">
                            R$ {divida.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </div>
                          <div className="text-xs text-slate-500 mt-1">Venc: {divida.data_vencimento}</div>
                        </div>
                      </div>
                      <div className="flex gap-2 flex-wrap">
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-pink-900/50 text-pink-300 border border-pink-700/50">
                          {divida.tipo}
                        </span>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                          divida.situacao === 'Em aberto' ? 'bg-yellow-900/50 text-yellow-300 border-yellow-700/50' :
                          divida.situacao === 'Vencida' ? 'bg-red-900/50 text-red-300 border-red-700/50' :
                          'bg-orange-900/50 text-orange-300 border-orange-700/50'
                        }`}>
                          {divida.situacao}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 bg-green-950/20 rounded-lg border border-green-800/30">
                  <CheckCircle2 className="w-16 h-16 text-green-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-green-300 mb-2">Nenhuma dívida encontrada</h3>
                  <p className="text-green-400/80">Não há registros de dívidas no Serasa</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>


        {/* Cadastral Tab */}
        <TabsContent value="cadastral" className="mt-6">
          <Card className="border-slate-800 bg-slate-900/50 backdrop-blur-xl">
            <CardHeader>
              <CardTitle className="text-slate-50 flex items-center gap-2">
                <Building2 className="w-6 h-6 text-blue-400" />
                Dados Cadastrais
              </CardTitle>
              <CardDescription>Informações da Receita Federal</CardDescription>
            </CardHeader>
            <CardContent>
              {result.dados_cadastrais ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm text-slate-400">Razão Social</div>
                      <div className="text-lg font-semibold text-slate-100">{result.dados_cadastrais.razao_social}</div>
                    </div>
                    <div>
                      <div className="text-sm text-slate-400">Nome Fantasia</div>
                      <div className="text-lg font-semibold text-slate-100">{result.dados_cadastrais.nome_fantasia || '-'}</div>
                    </div>
                    <div>
                      <div className="text-sm text-slate-400">CNPJ</div>
                      <div className="text-lg font-mono text-slate-100">{result.dados_cadastrais.cnpj}</div>
                    </div>
                    <div>
                      <div className="text-sm text-slate-400">Situação</div>
                      <div className="text-lg font-semibold text-emerald-400">{result.dados_cadastrais.situacao}</div>
                    </div>
                    <div>
                      <div className="text-sm text-slate-400">Data de Abertura</div>
                      <div className="text-lg text-slate-100">{result.dados_cadastrais.abertura}</div>
                    </div>
                    <div>
                      <div className="text-sm text-slate-400">Capital Social</div>
                      <div className="text-lg font-mono text-slate-100">{result.dados_cadastrais.capital_social}</div>
                    </div>
                  </div>
                  
                  <div className="pt-4 border-t border-slate-700">
                    <div className="text-sm text-slate-400 mb-1">Atividade Principal</div>
                    <div className="text-slate-200">{result.dados_cadastrais.atividade_principal || '-'}</div>
                  </div>

                  <div className="pt-4 border-t border-slate-700">
                    <div className="text-sm text-slate-400 mb-1">Endereço</div>
                    <div className="text-slate-200">{result.dados_cadastrais.endereco}</div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-700">
                    <div>
                      <div className="text-sm text-slate-400">Telefone</div>
                      <div className="text-slate-200">{result.dados_cadastrais.telefone || '-'}</div>
                    </div>
                    <div>
                      <div className="text-sm text-slate-400">Email</div>
                      <div className="text-slate-200">{result.dados_cadastrais.email || '-'}</div>
                    </div>
                  </div>

                  {result.dados_cadastrais.qsa && result.dados_cadastrais.qsa.length > 0 && (
                    <div className="pt-4 border-t border-slate-700">
                      <h4 className="font-semibold text-slate-200 mb-3 flex items-center gap-2">
                        <Users className="w-5 h-5 text-blue-400" />
                        Quadro de Sócio e Administradores
                      </h4>
                      <div className="space-y-2">
                        {result.dados_cadastrais.qsa.map((socio, idx) => (
                          <div key={idx} className="p-3 bg-slate-800/50 rounded">
                            <div className="font-medium text-slate-100">{socio.nome}</div>
                            <div className="text-sm text-slate-400">{socio.qual}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-400">
                  <p>Dados cadastrais disponíveis apenas para consultas de CNPJ</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Recent Queries Tab */}
        <TabsContent value="consultas" className="mt-6">
          <Card className="border-slate-800 bg-slate-900/50 backdrop-blur-xl">
            <CardHeader>
              <CardTitle className="text-slate-50">Últimas Consultas ao Documento</CardTitle>
              <CardDescription>Empresas que consultaram este documento recentemente</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {result.recent_queries && result.recent_queries.length > 0 ? (
                  result.recent_queries.map((query, idx) => (
                    <div key={idx} className="flex justify-between items-center p-3 bg-slate-800/50 rounded hover:bg-slate-800 transition-colors">
                      <div className="font-medium text-slate-200">{query.empresa}</div>
                      <div className="text-sm text-slate-400">
                        {new Date(query.data).toLocaleString('pt-BR')}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-slate-400">
                    <p>Nenhuma consulta recente registrada</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* QR Code Validation */}
      <Card className="border-slate-800 bg-slate-900/50 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-slate-50 flex items-center gap-2">
            <QrCode className="w-6 h-6 text-blue-400" />
            Validação do Relatório
          </CardTitle>
          <CardDescription>Escaneie o QR Code para validar a autenticidade desta consulta</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center gap-4">
            <div className="p-4 bg-white rounded-lg" data-testid="qr-code">
              <QRCodeCanvas value={`projetodez-consulta-${data.id}`} size={150} />
            </div>
            <div className="text-center">
              <p className="text-sm text-slate-400">ID de Validação:</p>
              <p className="font-mono text-slate-300 text-sm">{data.id}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ConsultationResult;