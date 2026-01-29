import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Shield, Lock, Mail, User, Building2, Sparkles, TrendingUp, CheckCircle } from "lucide-react";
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
    <div className="min-h-screen animated-background flex items-center justify-center p-4 relative overflow-hidden">
      {/* Floating elements */}
      <div className="absolute top-20 left-10 w-72 h-72 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float"></div>
      <div className="absolute bottom-20 right-10 w-72 h-72 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float" style={{animationDelay: '1s'}}></div>
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float" style={{animationDelay: '2s'}}></div>

      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-center relative z-10">
        {/* Left side - Info */}
        <div className="text-white space-y-6 lg:pr-12">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-3 rounded-xl bg-white/20 backdrop-blur-lg animate-pulse-glow">
              <Shield className="w-10 h-10 text-white icon-float" />
            </div>
            <div>
              <h1 className="font-heading text-4xl font-black">Projetodez</h1>
              <p className="text-white/80 text-lg font-semibold">Soluções Inteligentes</p>
            </div>
          </div>
          
          <h2 className="font-heading text-5xl font-black leading-tight">
            Análise de Crédito
            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-pink-200 to-purple-200">
              Completa e Segura
            </span>
          </h2>
          
          <p className="text-xl text-white/90 leading-relaxed">
            Consulte CPF e CNPJ com dados reais da Receita Federal, protestos do CenProt e informações de crédito do Serasa
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-6">
            <div className="flex items-start gap-3 p-4 rounded-xl bg-white/10 backdrop-blur-lg border border-white/20">
              <CheckCircle className="w-6 h-6 text-green-300 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-bold text-white">Dados Reais</h3>
                <p className="text-sm text-white/80">ReceitaWS oficial</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3 p-4 rounded-xl bg-white/10 backdrop-blur-lg border border-white/20">
              <TrendingUp className="w-6 h-6 text-blue-300 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-bold text-white">Score Completo</h3>
                <p className="text-sm text-white/80">4 birôs de crédito</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3 p-4 rounded-xl bg-white/10 backdrop-blur-lg border border-white/20">
              <Sparkles className="w-6 h-6 text-purple-300 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-bold text-white">Protestos</h3>
                <p className="text-sm text-white/80">Integração CenProt</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3 p-4 rounded-xl bg-white/10 backdrop-blur-lg border border-white/20">
              <Shield className="w-6 h-6 text-pink-300 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-bold text-white">100% Seguro</h3>
                <p className="text-sm text-white/80">Criptografia ponta a ponta</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right side - Login form */}
        <div className="w-full">
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6 bg-white/10 backdrop-blur-lg border border-white/20 p-1" data-testid="auth-tabs">
              <TabsTrigger 
                value="login" 
                data-testid="login-tab"
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-500 data-[state=active]:text-white font-semibold"
              >
                Login
              </TabsTrigger>
              <TabsTrigger 
                value="register" 
                data-testid="register-tab"
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-500 data-[state=active]:text-white font-semibold"
              >
                Criar Conta
              </TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <Card className="border-2 border-white/20 bg-white/10 backdrop-blur-xl vibrant-card">
                <CardHeader>
                  <CardTitle className="text-white text-2xl font-bold">Entrar na sua conta</CardTitle>
                  <CardDescription className="text-white/80">Digite suas credenciais para acessar</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleLogin} className="space-y-5">
                    <div className="space-y-2">
                      <Label htmlFor="login-email" className="text-white font-semibold flex items-center gap-2">
                        <Mail className="w-4 h-4" />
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
                        className="bg-white/20 border-white/30 text-white placeholder:text-white/60 focus:border-purple-400 focus:ring-purple-400 h-12 input-vibrant"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="login-password" className="text-white font-semibold flex items-center gap-2">
                        <Lock className="w-4 h-4" />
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
                        className="bg-white/20 border-white/30 text-white placeholder:text-white/60 focus:border-purple-400 focus:ring-purple-400 h-12 input-vibrant"
                      />
                    </div>
                    <Button 
                      type="submit" 
                      className="w-full h-12 text-base font-bold btn-vibrant"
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
              <Card className="border-2 border-white/20 bg-white/10 backdrop-blur-xl vibrant-card">
                <CardHeader>
                  <CardTitle className="text-white text-2xl font-bold">Criar nova conta</CardTitle>
                  <CardDescription className="text-white/80">Cadastre-se para começar a consultar</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleRegister} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="register-name" className="text-white font-semibold flex items-center gap-2">
                        <User className="w-4 h-4" />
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
                        className="bg-white/20 border-white/30 text-white placeholder:text-white/60 focus:border-purple-400 focus:ring-purple-400 h-11 input-vibrant"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="register-email" className="text-white font-semibold flex items-center gap-2">
                        <Mail className="w-4 h-4" />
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
                        className="bg-white/20 border-white/30 text-white placeholder:text-white/60 focus:border-purple-400 focus:ring-purple-400 h-11 input-vibrant"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="register-company" className="text-white font-semibold flex items-center gap-2">
                        <Building2 className="w-4 h-4" />
                        Empresa (opcional)
                      </Label>
                      <Input
                        id="register-company"
                        data-testid="register-company-input"
                        type="text"
                        placeholder="Nome da empresa"
                        value={registerData.company}
                        onChange={(e) => setRegisterData({ ...registerData, company: e.target.value })}
                        className="bg-white/20 border-white/30 text-white placeholder:text-white/60 focus:border-purple-400 focus:ring-purple-400 h-11 input-vibrant"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="register-password" className="text-white font-semibold flex items-center gap-2">
                        <Lock className="w-4 h-4" />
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
                        className="bg-white/20 border-white/30 text-white placeholder:text-white/60 focus:border-purple-400 focus:ring-purple-400 h-11 input-vibrant"
                      />
                    </div>
                    <Button 
                      type="submit" 
                      className="w-full h-12 text-base font-bold btn-vibrant"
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
        </div>
      </div>
    </div>
  );
};

export default Login;
