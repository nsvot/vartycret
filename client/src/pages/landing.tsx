import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Shield, Lock, ShieldQuestion, EyeOff, AlertTriangle } from "lucide-react";

export default function Landing() {
  const handleSignIn = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-dark-950 flex items-center justify-center" data-testid="page-landing">
      <div className="text-center max-w-md mx-4">
        {/* Logo/Brand */}
        <div className="mb-8">
          <div className="w-16 h-16 bg-primary-500 rounded-xl flex items-center justify-center mx-auto mb-4">
            <Shield className="text-white text-2xl w-8 h-8" />
          </div>
          <h1 className="text-3xl font-bold text-dark-50">Vartycret</h1>
          <p className="text-dark-400 mt-2">Secure, encrypted document editor</p>
        </div>

        {/* Security Features */}
        <Card className="bg-surface border-border rounded-xl mb-8 text-left">
          <CardContent className="pt-6">
            <h3 className="font-semibold text-dark-50 mb-4">Your Privacy, Protected</h3>
            <div className="space-y-3 text-sm text-dark-300">
              <div className="flex items-start space-x-3">
                <Lock className="text-green-400 mt-1 w-4 h-4 flex-shrink-0" />
                <div>
                  <strong className="text-dark-50">End-to-End Encryption</strong>
                  <p className="text-dark-400">Documents encrypted locally before upload</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <ShieldQuestion className="text-blue-400 mt-1 w-4 h-4 flex-shrink-0" />
                <div>
                  <strong className="text-dark-50">Single User Only</strong>
                  <p className="text-dark-400">No sharing, no collaboration, just your private documents</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <EyeOff className="text-purple-400 mt-1 w-4 h-4 flex-shrink-0" />
                <div>
                  <strong className="text-dark-50">Zero Knowledge</strong>
                  <p className="text-dark-400">We cannot read your documents, even if we wanted to</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Login Button */}
        <Button
          onClick={handleSignIn}
          className="w-full bg-white hover:bg-gray-100 text-gray-900 font-medium py-4 px-6 rounded-xl transition-colors flex items-center justify-center space-x-3"
          data-testid="button-sign-in"
        >
          <svg className="w-6 h-6" viewBox="0 0 24 24">
            <path fill="#4285f4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34a853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#fbbc05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
            <path fill="#ea4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          <span>Continue with Google</span>
        </Button>

        {/* Warning */}
        <Alert className="mt-6 bg-red-500 bg-opacity-10 border-red-500 border-opacity-30 text-left">
          <AlertTriangle className="w-4 h-4 text-red-400" />
          <AlertDescription>
            <strong className="text-red-200">Important:</strong>
            <p className="text-red-300 mt-1">
              If you lose your encryption passphrase or local key, your documents cannot be recovered. 
              Please store your passphrase securely.
            </p>
          </AlertDescription>
        </Alert>
      </div>
    </div>
  );
}
