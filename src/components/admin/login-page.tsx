'use client'

import { useState, useEffect } from 'react'
import { signIn } from 'next-auth/react'
import { Wheat, Loader2, Shield, Eye, EyeOff, UserPlus, LogIn, CheckCircle2, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'

export function LoginPage() {
  const [needsSetup, setNeedsSetup] = useState<boolean | null>(null)
  const [loading, setLoading] = useState(false)

  // Login state
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // Setup state
  const [setupName, setSetupName] = useState('')
  const [setupEmail, setSetupEmail] = useState('')
  const [setupPassword, setSetupPassword] = useState('')
  const [setupConfirm, setSetupConfirm] = useState('')
  const [showSetupPassword, setShowSetupPassword] = useState(false)

  useEffect(() => {
    fetch('/api/discover/setup')
      .then((r) => r.json())
      .then((data) => setNeedsSetup(data.setupRequired ?? false))
      .catch(() => setNeedsSetup(false))
  }, [])

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim() || !password) {
      toast.error('Please enter your email and password')
      return
    }
    setLoading(true)
    try {
      const result = await signIn('credentials', {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      })
      if (result?.error) {
        toast.error('Invalid email or password')
      } else {
        toast.success('Welcome back!')
      }
    } catch {
      toast.error('An error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function handleSetup(e: React.FormEvent) {
    e.preventDefault()

    if (!setupName.trim() || setupName.trim().length < 2) {
      toast.error('Name must be at least 2 characters')
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(setupEmail.trim())) {
      toast.error('Please enter a valid email address')
      return
    }

    if (setupPassword.length < 10) {
      toast.error('Password must be at least 10 characters')
      return
    }

    const hasUpper = /[A-Z]/.test(setupPassword)
    const hasLower = /[a-z]/.test(setupPassword)
    const hasNumber = /[0-9]/.test(setupPassword)
    const hasSpecial = /[^A-Za-z0-9]/.test(setupPassword)
    if (!hasUpper || !hasLower || !hasNumber || !hasSpecial) {
      toast.error('Password needs uppercase, lowercase, number, and special character (!@#$%...)')
      return
    }

    if (setupPassword !== setupConfirm) {
      toast.error('Passwords do not match')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/discover/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: setupName.trim(),
          email: setupEmail.trim().toLowerCase(),
          password: setupPassword,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        toast.error(data.error || 'Setup failed')
        return
      }

      toast.success('Admin account created! Signing you in...')

      // Auto sign in after setup
      const result = await signIn('credentials', {
        email: setupEmail.trim().toLowerCase(),
        password: setupPassword,
        redirect: false,
      })

      if (result?.error) {
        toast.success('Account created! Please sign in with your credentials.')
        setNeedsSetup(false)
      }
    } catch {
      toast.error('Setup failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Loading state while checking setup
  if (needsSetup === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 p-4">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
          <p className="text-sm text-amber-700">Checking system status...</p>
        </div>
      </div>
    )
  }

  // Setup flow — first time, no admin exists
  if (needsSetup) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 p-4">
        <div className="w-full max-w-md">
          <Card className="border-amber-200/60 shadow-lg shadow-amber-100/50 overflow-hidden">
            <div className="h-2 bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-500" />
            <CardHeader className="text-center pb-2 pt-8">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 shadow-md">
                <Shield className="h-8 w-8 text-white" />
              </div>
              <CardTitle className="text-2xl font-bold text-amber-900">
                Initial Setup
              </CardTitle>
              <CardDescription className="text-amber-700/80 mt-1">
                Create the admin account for your Discover content management system
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4 pb-8">
              <div className="mb-6 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                <p className="text-xs text-emerald-700 leading-relaxed">
                  <strong>First-time setup.</strong> This creates your administrator account with full access.
                  Your password is encrypted with bcrypt (cost factor 12). This setup can only be done once.
                </p>
              </div>
              <form onSubmit={handleSetup} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="setup-name" className="text-amber-900">Full Name *</Label>
                  <Input
                    id="setup-name"
                    type="text"
                    placeholder="Your name"
                    value={setupName}
                    onChange={(e) => setSetupName(e.target.value)}
                    required
                    className="border-amber-200 focus:border-amber-400 focus:ring-amber-400/20"
                    disabled={loading}
                    autoFocus
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="setup-email" className="text-amber-900">Admin Email *</Label>
                  <Input
                    id="setup-email"
                    type="email"
                    placeholder="admin@example.com"
                    value={setupEmail}
                    onChange={(e) => setSetupEmail(e.target.value)}
                    required
                    className="border-amber-200 focus:border-amber-400 focus:ring-amber-400/20"
                    disabled={loading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="setup-password" className="text-amber-900">Password *</Label>
                  <div className="relative">
                    <Input
                      id="setup-password"
                      type={showSetupPassword ? 'text' : 'password'}
                      placeholder="Min 10 chars, upper+lower+number+special"
                      value={setupPassword}
                      onChange={(e) => setSetupPassword(e.target.value)}
                      required
                      className="border-amber-200 focus:border-amber-400 focus:ring-amber-400/20 pr-10"
                      disabled={loading}
                    />
                    <button
                      type="button"
                      onClick={() => setShowSetupPassword(!showSetupPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-amber-500 hover:text-amber-700 cursor-pointer"
                      tabIndex={-1}
                    >
                      {showSetupPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="setup-confirm" className="text-amber-900">Confirm Password *</Label>
                  <div className="relative">
                    <Input
                      id="setup-confirm"
                      type={showSetupPassword ? 'text' : 'password'}
                      placeholder="Re-enter your password"
                      value={setupConfirm}
                      onChange={(e) => setSetupConfirm(e.target.value)}
                      required
                      className="border-amber-200 focus:border-amber-400 focus:ring-amber-400/20 pr-10"
                      disabled={loading}
                    />
                  </div>
                </div>
                <Button
                  type="submit"
                  className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-medium mt-6 cursor-pointer"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating account...
                    </>
                  ) : (
                    <>
                      <UserPlus className="mr-2 h-4 w-4" />
                      Create Admin Account
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
          <div className="mt-4 flex items-center justify-center gap-2 text-xs text-amber-600/60">
            <Lock className="h-3 w-3" />
            <span>Password encrypted with bcrypt · JWT sessions · 24h expiry</span>
          </div>
        </div>
      </div>
    )
  }

  // Normal login flow
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 p-4">
      <div className="w-full max-w-md">
        <Card className="border-amber-200/60 shadow-lg shadow-amber-100/50 overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-amber-400 via-orange-400 to-yellow-500" />
          <CardHeader className="text-center pb-2 pt-8">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 shadow-md">
              <Wheat className="h-8 w-8 text-white" />
            </div>
            <CardTitle className="text-2xl font-bold text-amber-900">
              Discover Admin
            </CardTitle>
            <CardDescription className="text-amber-700/80 mt-1">
              Grain Storage Moisture Monitoring System
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4 pb-8">
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-amber-900">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@discover.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="border-amber-200 focus:border-amber-400 focus:ring-amber-400/20"
                  disabled={loading}
                  autoFocus
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-amber-900">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="border-amber-200 focus:border-amber-400 focus:ring-amber-400/20 pr-10"
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-amber-500 hover:text-amber-700 cursor-pointer"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-medium mt-6 cursor-pointer"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    <LogIn className="mr-2 h-4 w-4" />
                    Sign In
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
        <div className="mt-4 flex items-center justify-center gap-2 text-xs text-amber-600/60">
          <Shield className="h-3 w-3" />
          <span>Agricultural Content Management System · Secure Admin Panel</span>
        </div>
      </div>
    </div>
  )
}
