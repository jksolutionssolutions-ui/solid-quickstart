import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { LogOut, Search, History as HistoryIcon, FileText } from "lucide-react";
import ConsultationForm from "@/components/ConsultationForm";
import ConsultationResult from "@/components/ConsultationResult";
import History from "@/components/History";
import { useToast } from "@/hooks/use-toast";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [user, setUser] = useState(null);
  const [activeView, setActiveView] = useState('consult');
  const [consultationResult, setConsultationResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const handleConsult = async (document, documentType) => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${API}/consult`,
        { document, document_type: documentType },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setConsultationResult(response.data);
      setActiveView('result');
      
      toast({
        title: "Consulta realizada com sucesso",
        description: `Documento ${document} consultado`,
      });
    } catch (error) {
      toast({
        title: "Erro na consulta",
        description: error.response?.data?.detail || "Erro ao consultar documento",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewHistory = () => {
    setActiveView('history');
  };

  const handleViewConsultation = async (consultationId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `${API}/consultation/${consultationId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setConsultationResult(response.data);
      setActiveView('result');
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro ao carregar consulta",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-background font-sans antialiased">
      {/* Header */}
      <header className="sticky top-0 z-40 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-8">
          <div className="flex items-center gap-3">
            <FileText className="w-8 h-8 text-blue-500" />
            <div>
              <h1 className="font-heading text-xl font-bold text-white">Projetodez</h1>
              <p className="text-xs text-slate-400">Soluções Inteligentes</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="text-right hidden md:block">
              <p className="text-sm text-slate-300">{user?.name}</p>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="border-slate-700 hover:bg-slate-800"
              data-testid="logout-button"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <div className="border-b border-border/40 bg-slate-900/50">
        <div className="container mx-auto px-4 md:px-8">
          <nav className="flex gap-6 py-4">
            <button
              onClick={() => setActiveView('consult')}
              className={`flex items-center gap-2 px-4 py-2 rounded-md transition-colors ${
                activeView === 'consult' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
              data-testid="consult-nav-button"
            >
              <Search className="w-4 h-4" />
              Nova Consulta
            </button>
            <button
              onClick={handleViewHistory}
              className={`flex items-center gap-2 px-4 py-2 rounded-md transition-colors ${
                activeView === 'history' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
              data-testid="history-nav-button"
            >
              <HistoryIcon className="w-4 h-4" />
              Histórico
            </button>
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <main className="container mx-auto p-4 md:p-8 max-w-7xl">
        {activeView === 'consult' && (
          <ConsultationForm onConsult={handleConsult} isLoading={isLoading} />
        )}
        {activeView === 'result' && consultationResult && (
          <ConsultationResult data={consultationResult} />
        )}
        {activeView === 'history' && (
          <History onViewConsultation={handleViewConsultation} />
        )}
      </main>
    </div>
  );
};

export default Dashboard;