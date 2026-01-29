import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Shield, Lock, Mail, User, Building2, Sparkles, TrendingUp, CheckCircle2, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Login = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [registerData, setRegisterData] = useState({
    email: "",
    password: "",
    name: "",
    company: ""
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await axios.post(`${API}/auth/login`, loginData);
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      
      toast({
        title: "Login realizado com sucesso",
        description: `Bem-vindo, ${response.data.user.name}!`,
      });
      
      navigate('/dashboard');
    } catch (error) {
      toast({
        title: "Erro ao fazer login",
        description: error.response?.data?.detail || "Email ou senha inválidos",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await axios.post(`${API}/auth/register`, registerData);
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      
      toast({
        title: "Conta criada com sucesso",
        description: "Você já está logado!",
      });
      
      navigate('/dashboard');
    } catch (error) {
      toast({
        title: "Erro ao criar conta",
        description: error.response?.data?.detail || "Erro ao registrar usuário",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen login-bg flex items-center justify-center p-4 relative">
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-12 items-center relative z-10">
        {/* Left side - Branding */}
        <div className="space-y-8">
          <div className="flex items-center gap-3">
            <div className="p-4 rounded-2xl bg-white shadow-soft border-2 border-pink-200">
              <Shield className="w-12 h-12 text-pink-500" />
            </div>
            <div>
              <h1 className="font-heading text-5xl font-black text-gray-800">Projetodez</h1>
              <p className="text-pink-600 text-lg font-semibold">Soluções Inteligentes</p>
            </div>
          </div>
          
          <div>
            <h2 className="font-heading text-4xl font-bold text-gray-800 mb-4">
              Análise de Crédito
            </h2>
            <p className="text-3xl font-bold">
              <span className="text-gradient-pink">Completa e Confiável</span>
            </p>
          </div>
          
          <p className="text-xl text-gray-600 leading-relaxed">
            Consulte CPF e CNPJ com dados reais da Receita Federal, protestos CenProt e informações completas dos principais birôs de crédito do Brasil
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
            <div className="p-5 rounded-xl bg-white shadow-soft border border-pink-100 elegant-card">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-pink-50">
                  <CheckCircle2 className="w-6 h-6 text-pink-500" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-800 mb-1">Dados Oficiais</h3>
                  <p className="text-sm text-gray-600">Receita Federal e Gov</p>
                </div>
              </div>
            </div>
            
            <div className="p-5 rounded-xl bg-white shadow-soft border border-blue-100 elegant-card">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-blue-50">
                  <TrendingUp className="w-6 h-6 text-blue-500" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-800 mb-1">Score Completo</h3>
                  <p className="text-sm text-gray-600">4 birôs + CenProt</p>
                </div>
              </div>
            </div>
            
            <div className="p-5 rounded-xl bg-white shadow-soft border border-purple-100 elegant-card">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-purple-50">
                  <Sparkles className="w-6 h-6 text-purple-500" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-800 mb-1">Protestos Reais</h3>
                  <p className="text-sm text-gray-600">Cartórios CenProt</p>
                </div>
              </div>
            </div>
            
            <div className="p-5 rounded-xl bg-white shadow-soft border border-green-100 elegant-card">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-green-50">
                  <FileText className="w-6 h-6 text-green-500" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-800 mb-1">Relatório PDF</h3>
                  <p className="text-sm text-gray-600">Com QR Code válido</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right side - Login form */}
        <div className="w-full">
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6 bg-white border-2 border-pink-100 p-1.5 shadow-soft" data-testid="auth-tabs">
              <TabsTrigger 
                value="login" 
                data-testid="login-tab"
                className="tab-modern rounded-lg py-3 font-semibold text-gray-700 data-[state=active]:text-white"
              >
                Entrar
              </TabsTrigger>
              <TabsTrigger 
                value="register" 
                data-testid="register-tab"
                className="tab-modern rounded-lg py-3 font-semibold text-gray-700 data-[state=active]:text-white"
              >
                Criar Conta
              </TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <Card className="border-2 border-pink-100 shadow-soft-lg elegant-card">
                <CardHeader className="space-y-1 pb-4">
                  <CardTitle className="text-2xl font-bold text-gray-800">Bem-vindo de volta</CardTitle>
                  <CardDescription className="text-gray-600">Entre com suas credenciais para acessar</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleLogin} className="space-y-5">
                    <div className="space-y-2">
                      <Label htmlFor="login-email" className="text-gray-700 font-semibold flex items-center gap-2">
                        <Mail className="w-4 h-4 text-pink-500" />
                        Email
                      </Label>
                      <Input
                        id="login-email"
                        data-testid="login-email-input"
                        type="email"
                        placeholder="seu@email.com"
                        value={loginData.email}
                        onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                        required
                        className="input-elegant h-12 text-base"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="login-password" className="text-gray-700 font-semibold flex items-center gap-2">
                        <Lock className="w-4 h-4 text-pink-500" />
                        Senha
                      </Label>
                      <Input
                        id="login-password"
                        data-testid="login-password-input"
                        type="password"
                        placeholder="••••••••"
                        value={loginData.password}
                        onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                        required
                        className="input-elegant h-12 text-base"
                      />
                    </div>
                    <Button 
                      type="submit" 
                      className="w-full h-12 text-base font-bold btn-pink rounded-lg"
                      disabled={isLoading}
                      data-testid="login-submit-button"
                    >
                      {isLoading ? "Entrando..." : "Entrar"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="register">
              <Card className="border-2 border-pink-100 shadow-soft-lg elegant-card">
                <CardHeader className="space-y-1 pb-4">
                  <CardTitle className="text-2xl font-bold text-gray-800">Criar nova conta</CardTitle>
                  <CardDescription className="text-gray-600">Preencha os dados para começar</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleRegister} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="register-name" className="text-gray-700 font-semibold flex items-center gap-2">
                        <User className="w-4 h-4 text-pink-500" />
                        Nome Completo
                      </Label>
                      <Input
                        id="register-name"
                        data-testid="register-name-input"
                        type="text"
                        placeholder="Seu nome"
                        value={registerData.name}
                        onChange={(e) => setRegisterData({ ...registerData, name: e.target.value })}
                        required
                        className="input-elegant h-11 text-base"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="register-email" className="text-gray-700 font-semibold flex items-center gap-2">
                        <Mail className="w-4 h-4 text-pink-500" />
                        Email
                      </Label>
                      <Input
                        id="register-email"
                        data-testid="register-email-input"
                        type="email"
                        placeholder="seu@email.com"
                        value={registerData.email}
                        onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                        required
                        className="input-elegant h-11 text-base"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="register-company" className="text-gray-700 font-semibold flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-pink-500" />
                        Empresa (opcional)
                      </Label>
                      <Input
                        id="register-company"
                        data-testid="register-company-input"
                        type="text"
                        placeholder="Nome da empresa"
                        value={registerData.company}
                        onChange={(e) => setRegisterData({ ...registerData, company: e.target.value })}
                        className="input-elegant h-11 text-base"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="register-password" className="text-gray-700 font-semibold flex items-center gap-2">
                        <Lock className="w-4 h-4 text-pink-500" />
                        Senha
                      </Label>
                      <Input
                        id="register-password"
                        data-testid="register-password-input"
                        type="password"
                        placeholder="••••••••"
                        value={registerData.password}
                        onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                        required
                        className="input-elegant h-11 text-base"
                      />
                    </div>
                    <Button 
                      type="submit" 
                      className="w-full h-12 text-base font-bold btn-pink rounded-lg"
                      disabled={isLoading}
                      data-testid="register-submit-button"
                    >
                      {isLoading ? "Criando conta..." : "Criar Conta"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <div className="mt-6 p-4 rounded-xl bg-white border border-pink-100 shadow-soft">
            <div className="flex items-center gap-3">
              <Shield className="w-5 h-5 text-pink-500" />
              <p className="text-sm text-gray-600">
                <strong className="text-gray-800">100% Seguro:</strong> Seus dados são protegidos com criptografia de ponta a ponta
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
