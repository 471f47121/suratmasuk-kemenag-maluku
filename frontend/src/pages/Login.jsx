import React, { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { formatError } from "@/lib/api";
import { LogIn, Loader2 } from "lucide-react";

const KEMENAG_LOGO = "https://upload.wikimedia.org/wikipedia/commons/f/f2/Lambang_Kementerian_Agama.svg";

export default function Login() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState("admin@kemenag.go.id");
  const [password, setPassword] = useState("admin123");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  if (user) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success("Login berhasil");
      navigate("/");
    } catch (err) {
      toast.error(formatError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-kemenag-light via-slate-50 to-slate-100 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <img src={KEMENAG_LOGO} alt="Kemenag" className="h-20 w-20 mx-auto mb-3" />
          <h1 className="font-heading font-bold text-2xl text-slate-900">Manajemen Surat Dinas</h1>
          <p className="text-sm text-slate-500 mt-1">Kanwil Kementerian Agama Provinsi Maluku</p>
        </div>

        <Card className="shadow-lg border-slate-200">
          <CardContent className="p-6">
            <form onSubmit={submit} className="space-y-4">
              <div>
                <Label htmlFor="email" className="text-slate-700">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  data-testid="login-email-input"
                  className="mt-1"
                  placeholder="nama@kemenag.go.id"
                />
              </div>
              <div>
                <Label htmlFor="password" className="text-slate-700">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  data-testid="login-password-input"
                  className="mt-1"
                />
              </div>
              <Button
                type="submit"
                disabled={loading}
                data-testid="login-submit-button"
                className="w-full bg-kemenag hover:bg-kemenag-dark text-white h-11"
              >
                {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <LogIn className="w-4 h-4 mr-2" />}
                Masuk
              </Button>
            </form>

            <div className="mt-5 pt-4 border-t text-xs text-slate-500">
              <div className="font-semibold text-slate-600 mb-1">Akun Demo:</div>
              <div>• admin@kemenag.go.id / admin123 (Admin)</div>
              <div>• pimpinan@kemenag.go.id / pimpinan123 (Pimpinan)</div>
              <div>• staff@kemenag.go.id / staff123 (Staff)</div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
