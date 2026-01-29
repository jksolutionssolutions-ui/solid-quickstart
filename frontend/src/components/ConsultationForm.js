import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, CreditCard, Building2, CheckCircle } from "lucide-react";

const ConsultationForm = ({ onConsult, isLoading }) => {
  const [selectedReportType, setSelectedReportType] = useState(null);
  const [showModal, setShowModal] = useState(false);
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
    if (selectedReportType.includes('pf')) {
      setDocument(formatCPF(value));
    } else {
      setDocument(formatCNPJ(value));
    }
  };

  const handleReportTypeClick = (reportType) => {
    setSelectedReportType(reportType);
    setDocument('');
    setShowModal(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const documentType = selectedReportType.includes('pj') ? 'CNPJ' : 'CPF';
    onConsult(document, documentType, selectedReportType);
    setShowModal(false);
    setDocument('');
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setDocument('');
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
    <>
      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <h2 className="font-heading text-4xl font-bold text-gray-800 mb-3">
            Consulta de Crédito
          </h2>
          <p className="text-gray-600 text-lg">
            Escolha o tipo de relatório e obtenha informações completas
          </p>
        </div>

        <Card className="border-2 border-pink-100 shadow-soft-lg elegant-card">
          <CardHeader className="border-b border-pink-50 bg-gradient-to-r from-pink-50 to-white">
            <CardTitle className="text-gray-800 flex items-center gap-2 text-2xl">
              <Search className="w-7 h-7 text-pink-500" />
              Selecione o Tipo de Relatório
            </CardTitle>
            <CardDescription className="text-gray-600 text-base">Escolha entre relatórios básicos ou avançados para PJ ou PF</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            {/* Report Type Selection */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reportTypes.map((type) => {
                const Icon = type.icon;
                const colorClasses = {
                  pink: 'border-pink-300 bg-pink-50 hover:border-pink-400 hover:shadow-lg',
                  blue: 'border-blue-300 bg-blue-50 hover:border-blue-400 hover:shadow-lg',
                  purple: 'border-purple-300 bg-purple-50 hover:border-purple-400 hover:shadow-lg',
                  green: 'border-green-300 bg-green-50 hover:border-green-400 hover:shadow-lg'
                };

                return (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => handleReportTypeClick(type.id)}
                    className={`p-6 rounded-xl border-2 transition-all text-left hover:scale-105 ${colorClasses[type.color]}`}
                    data-testid={`${type.id}-button`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`p-3 rounded-lg bg-white shadow-sm`}>
                        <Icon className={`w-7 h-7 text-${type.color}-600`} />
                      </div>
                      <div className="flex-1">
                        <h3 className={`font-bold text-lg mb-1 text-gray-800`}>
                          {type.label}
                        </h3>
                        <p className="text-sm text-gray-600 leading-relaxed">
                          {type.description}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <div className="mt-6 p-5 rounded-xl bg-white border-2 border-blue-100 shadow-soft">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-blue-50">
              <Search className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <p className="text-sm text-gray-700 leading-relaxed">
                <strong className="text-gray-800 font-semibold">Informação:</strong> Relatórios PJ utilizam dados reais da Receita Federal (ReceitaWS). 
                Relatórios PF são validados pela API do Ministério da Saúde. Processos judiciais, protestos e dados de crédito são simulados para demonstração.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Modal para inserir documento */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50" onClick={handleCloseModal}>
          <Card className="w-full max-w-md border-2 border-pink-200 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <CardHeader className="border-b border-pink-100 bg-gradient-to-r from-pink-50 to-white">
              <CardTitle className="text-gray-800 text-xl">
                {reportTypes.find(t => t.id === selectedReportType)?.label}
              </CardTitle>
              <CardDescription>
                Digite o {selectedReportType?.includes('pj') ? 'CNPJ' : 'CPF'} para consultar
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="document-modal-input" className="text-gray-700 text-base font-semibold">
                    {selectedReportType?.includes('pj') ? 'Número do CNPJ' : 'Número do CPF'}
                  </Label>
                  <Input
                    id="document-modal-input"
                    data-testid="document-modal-input"
                    type="text"
                    placeholder={selectedReportType?.includes('pj') ? '00.000.000/0000-00' : '000.000.000-00'}
                    value={document}
                    onChange={handleDocumentChange}
                    required
                    autoFocus
                    className="input-elegant h-14 text-lg font-mono"
                  />
                  <p className="text-xs text-gray-500">Digite apenas números, a formatação será automática</p>
                </div>

                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCloseModal}
                    className="flex-1 h-12 border-2 border-gray-300"
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1 btn-pink h-12 text-base rounded-lg"
                    disabled={isLoading || !document}
                    data-testid="modal-consult-submit-button"
                  >
                    {isLoading ? (
                      <>
                        <span className="animate-spin mr-2">○</span>
                        Consultando...
                      </>
                    ) : (
                      <>
                        <Search className="w-5 h-5 mr-2" />
                        Consultar
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
};

export default ConsultationForm;