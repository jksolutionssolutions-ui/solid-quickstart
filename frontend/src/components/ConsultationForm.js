import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, CreditCard, Building2 } from "lucide-react";

const ConsultationForm = ({ onConsult, isLoading }) => {
  const [documentType, setDocumentType] = useState('CPF');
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
    if (documentType === 'CPF') {
      setDocument(formatCPF(value));
    } else {
      setDocument(formatCNPJ(value));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onConsult(document, documentType);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h2 className="font-heading text-3xl font-bold text-white mb-2">
          Consulta de Crédito
        </h2>
        <p className="text-slate-400">
          Consulte CPF ou CNPJ e obtenha relatório completo dos principais birôs de crédito
        </p>
      </div>

      <Card className="border-slate-800 bg-slate-900/50 backdrop-blur-xl shadow-2xl">
        <CardHeader>
          <CardTitle className="text-slate-50 flex items-center gap-2">
            <Search className="w-6 h-6 text-blue-500" />
            Nova Consulta
          </CardTitle>
          <CardDescription>Selecione o tipo de documento e informe o número</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={documentType} onValueChange={(v) => { setDocumentType(v); setDocument(''); }} className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6" data-testid="document-type-tabs">
              <TabsTrigger value="CPF" data-testid="cpf-tab">
                <CreditCard className="w-4 h-4 mr-2" />
                CPF
              </TabsTrigger>
              <TabsTrigger value="CNPJ" data-testid="cnpj-tab">
                <Building2 className="w-4 h-4 mr-2" />
                CNPJ
              </TabsTrigger>
            </TabsList>

            <form onSubmit={handleSubmit} className="space-y-6">
              <TabsContent value="CPF" className="mt-0">
                <div className="space-y-2">
                  <Label htmlFor="cpf-input" className="text-slate-300 text-base">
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
                    className="bg-slate-800 border-slate-700 text-slate-100 h-12 text-lg font-mono"
                  />
                  <p className="text-xs text-slate-500">Digite apenas números, a formatação será automática</p>
                </div>
              </TabsContent>

              <TabsContent value="CNPJ" className="mt-0">
                <div className="space-y-2">
                  <Label htmlFor="cnpj-input" className="text-slate-300 text-base">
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
                    className="bg-slate-800 border-slate-700 text-slate-100 h-12 text-lg font-mono"
                  />
                  <p className="text-xs text-slate-500">Digite apenas números, a formatação será automática</p>
                </div>
              </TabsContent>

              <Button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 h-12 text-base"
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

      <div className="mt-6 p-4 rounded-lg bg-blue-950/30 border border-blue-800/30">
        <p className="text-sm text-blue-300">
          <strong>Informação:</strong> As consultas de CNPJ utilizam dados reais da Receita Federal. 
          As informações de crédito são simuladas para demonstração.
        </p>
      </div>
    </div>
  );
};

export default ConsultationForm;