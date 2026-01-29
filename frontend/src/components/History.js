import { useState, useEffect } from "react";
import axios from "axios";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Eye, Download, FileText, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const History = ({ onViewConsultation }) => {
  const { toast } = useToast();
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/history`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setHistory(response.data);
    } catch (error) {
      toast({
        title: "Erro ao carregar histórico",
        description: "Tente novamente mais tarde",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadPDF = async (consultationId, e) => {
    e.stopPropagation();
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `${API}/download-pdf/${consultationId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          responseType: 'blob'
        }
      );
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `relatorio_${consultationId}.pdf`);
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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20" data-testid="history-loading">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="history-view">
      <div>
        <h2 className="font-heading text-3xl font-bold text-white mb-2">
          Histórico de Consultas
        </h2>
        <p className="text-slate-400">
          Visualize e baixe suas consultas anteriores
        </p>
      </div>

      <Card className="border-slate-800 bg-slate-900/50 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-slate-50 flex items-center gap-2">
            <FileText className="w-6 h-6 text-blue-400" />
            Suas Consultas
          </CardTitle>
          <CardDescription>
            {history.length} {history.length === 1 ? 'consulta realizada' : 'consultas realizadas'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-300 mb-2">Nenhuma consulta realizada</h3>
              <p className="text-slate-500">Suas consultas aparecerão aqui após serem realizadas</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-700 hover:bg-slate-800/50">
                    <TableHead className="text-slate-300">Tipo</TableHead>
                    <TableHead className="text-slate-300">Documento</TableHead>
                    <TableHead className="text-slate-300">Nome/Razão Social</TableHead>
                    <TableHead className="text-slate-300">Data</TableHead>
                    <TableHead className="text-slate-300 text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {history.map((item) => (
                    <TableRow 
                      key={item.id} 
                      className="border-slate-700 hover:bg-slate-800/50 cursor-pointer transition-colors"
                      data-testid={`history-row-${item.id}`}
                    >
                      <TableCell className="font-medium text-slate-300">
                        <span className="inline-block px-2 py-1 rounded bg-blue-950 text-blue-400 text-xs font-semibold">
                          {item.document_type}
                        </span>
                      </TableCell>
                      <TableCell className="font-mono text-slate-300">{item.document}</TableCell>
                      <TableCell className="text-slate-300">{item.result?.name || '-'}</TableCell>
                      <TableCell className="text-slate-400">
                        {new Date(item.consulted_at).toLocaleString('pt-BR')}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onViewConsultation(item.id)}
                            className="border-slate-700 hover:bg-slate-700 hover:text-white"
                            data-testid={`view-consultation-${item.id}`}
                          >
                            <Eye className="w-4 h-4 mr-1" />
                            Ver
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => handleDownloadPDF(item.id, e)}
                            className="border-slate-700 hover:bg-slate-700 hover:text-white"
                            data-testid={`download-pdf-${item.id}`}
                          >
                            <Download className="w-4 h-4 mr-1" />
                            PDF
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default History;