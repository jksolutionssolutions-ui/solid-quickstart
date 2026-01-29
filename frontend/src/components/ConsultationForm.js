import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, CreditCard, Building2 } from "lucide-react";

const ConsultationForm = ({ onConsult, isLoading }) => {
  const [reportType, setReportType] = useState('avancado_pj');
  const [document, setDocument] = useState('');

  const formatCPF = (value) => {
    return value
      .replace(/\D/g, '')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2')
      .substring(0, 14);
  };

  const formatCNPJ = (value) => {
    return value
      .replace(/\D/g, '')
      .replace(/(\d{2})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1/$2')
      .replace(/(\d{4})(\d{1,2})$/, '$1-$2')
      .substring(0, 18);
  };

  const handleDocumentChange = (e) => {
    const value = e.target.value;
    if (reportType.includes('pf')) {
      setDocument(formatCPF(value));
    } else {
      setDocument(formatCNPJ(value));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const documentType = reportType.includes('pj') ? 'CNPJ' : 'CPF';
    onConsult(document, documentType, reportType);
  };

  const reportTypes = [
    {
      id: 'avancado_pj',
      label: 'Relatório Avançado PJ',
      description: 'Dados cadastrais, QSA, histórico comercial, consultas, processos, protestos e dívidas',
      icon: Building2,
      color: 'pink'
    },
    {
      id: 'basico_pj',
      label: 'Relatório Básico PJ',
      description: 'Dados cadastrais, quadro societário e processos judiciais',
      icon: Building2,
      color: 'blue'
    },
    {
      id: 'avancado_pf',
      label: 'Relatório Avançado PF',
      description: 'Nome, nascimento, idade, mãe, endereço, telefone, email e processos',
      icon: CreditCard,
      color: 'purple'
    },
    {
      id: 'basico_pf',
      label: 'Relatório Básico PF',
      description: 'Nome completo e processos judiciais',
      icon: CreditCard,
      color: 'green'
    }
  ];

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h2 className="font-heading text-4xl font-bold text-gray-800 mb-3">
          Consulta de Crédito
        </h2>
        <p className="text-gray-600 text-lg">
          Consulte CPF ou CNPJ e obtenha relatório completo dos principais birôs de crédito
        </p>
      </div>

      <Card className="border-2 border-pink-100 shadow-soft-lg elegant-card">
        <CardHeader className="border-b border-pink-50 bg-gradient-to-r from-pink-50 to-white">
          <CardTitle className="text-gray-800 flex items-center gap-2 text-2xl">
            <Search className="w-7 h-7 text-pink-500" />
            Nova Consulta
          </CardTitle>
          <CardDescription className="text-gray-600 text-base">Selecione o tipo de documento e informe o número</CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <Tabs value={documentType} onValueChange={(v) => { setDocumentType(v); setDocument(''); }} className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6 bg-pink-50 border-2 border-pink-100 p-1.5" data-testid="document-type-tabs">
              <TabsTrigger value="CPF" data-testid="cpf-tab" className="tab-modern rounded-lg py-3 font-semibold">
                <CreditCard className="w-4 h-4 mr-2" />
                CPF
              </TabsTrigger>
              <TabsTrigger value="CNPJ" data-testid="cnpj-tab" className="tab-modern rounded-lg py-3 font-semibold">
                <Building2 className="w-4 h-4 mr-2" />
                CNPJ
              </TabsTrigger>
            </TabsList>

            <form onSubmit={handleSubmit} className="space-y-6">
              <TabsContent value="CPF" className="mt-0">
                <div className="space-y-2">
                  <Label htmlFor="cpf-input" className="text-gray-700 text-base font-semibold">
                    Número do CPF
                  </Label>
                  <Input
                    id="cpf-input"
                    data-testid="cpf-input"
                    type="text"
                    placeholder="000.000.000-00"
                    value={document}
                    onChange={handleDocumentChange}
                    required
                    className="input-elegant h-14 text-lg font-mono"
                  />
                  <p className="text-xs text-gray-500">Digite apenas números, a formatação será automática</p>
                </div>
              </TabsContent>

              <TabsContent value="CNPJ" className="mt-0">
                <div className="space-y-2">
                  <Label htmlFor="cnpj-input" className="text-gray-700 text-base font-semibold">
                    Número do CNPJ
                  </Label>
                  <Input
                    id="cnpj-input"
                    data-testid="cnpj-input"
                    type="text"
                    placeholder="00.000.000/0000-00"
                    value={document}
                    onChange={handleDocumentChange}
                    required
                    className="input-elegant h-14 text-lg font-mono"
                  />
                  <p className="text-xs text-gray-500">Digite apenas números, a formatação será automática</p>
                </div>
              </TabsContent>

              <Button
                type="submit"
                className="w-full btn-pink h-14 text-lg rounded-lg"
                disabled={isLoading || !document}
                data-testid="consult-submit-button"
              >
                {isLoading ? (
                  <>
                    <span className="animate-spin mr-2">○</span>
                    Consultando...
                  </>
                ) : (
                  <>
                    <Search className="w-5 h-5 mr-2" />
                    Realizar Consulta
                  </>
                )}
              </Button>
            </form>
          </Tabs>
        </CardContent>
      </Card>

      <div className="mt-6 p-5 rounded-xl bg-white border-2 border-blue-100 shadow-soft">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-blue-50">
            <Search className="w-5 h-5 text-blue-500" />
          </div>
          <div>
            <p className="text-sm text-gray-700 leading-relaxed">
              <strong className="text-gray-800 font-semibold">Informação:</strong> As consultas de CNPJ utilizam dados reais da Receita Federal (ReceitaWS). 
              CPF é validado pela API do Ministério da Saúde. As informações de crédito dos birôs são simuladas para demonstração.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConsultationForm;