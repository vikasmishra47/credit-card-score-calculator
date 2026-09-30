import { useState } from 'react'
import { getUserById, loginUser, registerUser } from '../api/userApi'
import ErrorBanner from '../components/ErrorBanner'
import FormField, { textInputProps } from '../components/FormField'
import Spinner from '../components/Spinner'
import { useApi } from '../hooks/useApi'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { cardClass, primaryButtonClass } from '../utils/styles'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Users() {
  const { push } = useToast()
  const auth = useAuth()
  const registerApi = useApi()
  const lookupApi = useApi()

  const [registerForm, setRegisterForm] = useState({
    username: '',
    password: '',
    email: '',
    role: 'USER',
  })
  const [registerErrors, setRegisterErrors] = useState({})
  const [loginForm, setLoginForm] = useState({ username: '', password: '' })
  const [loginErrors, setLoginErrors] = useState({})
  const [loginError, setLoginError] = useState(null)
  const [loggingIn, setLoggingIn] = useState(false)
  const [lookupId, setLookupId] = useState('1')
  const [lookupError, setLookupError] = useState('')

  function validateRegister() {
    const next = {}
    if (!registerForm.username.trim()) next.username = 'Username is required.'
    if (!registerForm.password) next.password = 'Password is required.'
    else if (registerForm.password.length < 6) next.password = 'Use at least 6 characters.'
    if (!registerForm.email.trim()) next.email = 'Email is required.'
    else if (!emailPattern.test(registerForm.email.trim())) next.email = 'Enter a valid email address.'
    if (!registerForm.role.trim()) next.role = 'Role is required.'
    setRegisterErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleRegister(event) {
    event.preventDefault()
    if (!validateRegister()) return
    const payload = {
      username: registerForm.username.trim(),
      password: registerForm.password,
      email: registerForm.email.trim(),
      role: registerForm.role.trim(),
    }
    try {
      const created = await registerApi.run(() => registerUser(payload))
      setRegisterForm((current) => ({ ...current, password: '' }))
      push({
        tone: 'success',
        title: 'User registered',
        message: created?.username ? `${created.username} can sign in.` : 'Registration succeeded.',
      })
    } catch (error) {
      push({ tone: 'error', title: 'Registration failed', message: error.message || 'Request failed' })
    }
  }

  async function handleLogin(event) {
    event.preventDefault()
    const next = {}
    if (!loginForm.username.trim()) next.username = 'Username is required.'
    if (!loginForm.password) next.password = 'Password is required.'
    setLoginErrors(next)
    if (Object.keys(next).length) return

    setLoggingIn(true)
    setLoginError(null)
    try {
      const session = await loginUser(loginForm.username.trim(), loginForm.password)
      auth.login(session)
      setLoginForm((current) => ({ ...current, password: '' }))
      push({
        tone: 'success',
        title: `Signed in as ${session.username}`,
        message: session.token ? 'Bearer token saved in this browser.' : 'No bearer token was returned.',
      })
    } catch (error) {
      const safe = error.authRequired || error.status === 401
        ? { ...error, authRequired: true, message: 'Login required' }
        : error
      setLoginError(safe.status === 401 ? { ...safe, authRequired: false, message: 'Those credentials were not accepted.' } : safe)
      push({
        tone: 'error',
        title: 'Sign in failed',
        message: error.status === 401 ? 'Those credentials were not accepted.' : error.message,
      })
    } finally {
      setLoggingIn(false)
    }
  }

  async function handleLookup(event) {
    event.preventDefault()
    if (!/^[1-9]\d*$/.test(lookupId.trim())) {
      setLookupError('Enter a whole number greater than 0.')
      return
    }
    setLookupError('')
    try {
      await lookupApi.run(() => getUserById(lookupId.trim()))
    } catch (error) {
      if (!error.notFound) {
        push({ tone: 'error', title: 'Lookup failed', message: error.authRequired ? 'Login required' : error.message })
      }
    }
  }

  const created = registerApi.data && typeof registerApi.data === 'object' ? registerApi.data : null
  const email = typeof lookupApi.data === 'string' ? lookupApi.data : lookupApi.data == null ? '' : JSON.stringify(lookupApi.data)

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">User Management</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-500 dark:text-slate-400">
          Register sends username, password, email, and role. Login stores the bearer token from the response header. The dev profile works without a token; other profiles need one. Tokens from this service expire after 10 minutes.
        </p>
      </header>

      <div className="grid gap-4 xl:grid-cols-3">
        <form onSubmit={handleRegister} noValidate className={`${cardClass} space-y-4`}>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Register</h2>
          <FormField id="register-username" label="Username" error={registerErrors.username}>
            <input
              {...textInputProps('register-username', registerErrors.username)}
              autoComplete="username"
              value={registerForm.username}
              onChange={(event) => setRegisterForm((current) => ({ ...current, username: event.target.value }))}
            />
          </FormField>
          <FormField id="register-password" label="Password" error={registerErrors.password}>
            <input
              {...textInputProps('register-password', registerErrors.password)}
              type="password"
              autoComplete="new-password"
              value={registerForm.password}
              onChange={(event) => setRegisterForm((current) => ({ ...current, password: event.target.value }))}
            />
          </FormField>
          <FormField id="register-email" label="Email" error={registerErrors.email}>
            <input
              {...textInputProps('register-email', registerErrors.email)}
              type="email"
              autoComplete="email"
              value={registerForm.email}
              onChange={(event) => setRegisterForm((current) => ({ ...current, email: event.target.value }))}
            />
          </FormField>
          <FormField id="register-role" label="Role" error={registerErrors.role} hint="Stored as a string. USER is a typical value.">
            <input
              {...textInputProps('register-role', registerErrors.role)}
              value={registerForm.role}
              onChange={(event) => setRegisterForm((current) => ({ ...current, role: event.target.value }))}
            />
          </FormField>
          {registerApi.error ? <ErrorBanner error={registerApi.error} /> : null}
          <button type="submit" className={primaryButtonClass} disabled={registerApi.loading}>
            {registerApi.loading ? <Spinner label="Registering" /> : 'Create account'}
          </button>
          {created ? (
            <dl className="rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-950">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Username</dt>
                <dd className="font-medium">{created.username}</dd>
              </div>
              <div className="mt-1 flex justify-between gap-3">
                <dt className="text-slate-500">Email</dt>
                <dd className="font-medium">{created.email}</dd>
              </div>
              <div className="mt-1 flex justify-between gap-3">
                <dt className="text-slate-500">Role</dt>
                <dd className="font-medium">{created.role}</dd>
              </div>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                The response does not include the numeric id. Look the user up below. The first account in an empty database is usually id 1.
              </p>
            </dl>
          ) : null}
        </form>

        <form onSubmit={handleLogin} noValidate className={`${cardClass} space-y-4`}>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Login</h2>
          <FormField id="login-username" label="Username" error={loginErrors.username}>
            <input
              {...textInputProps('login-username', loginErrors.username)}
              autoComplete="username"
              value={loginForm.username}
              onChange={(event) => setLoginForm((current) => ({ ...current, username: event.target.value }))}
            />
          </FormField>
          <FormField id="login-password" label="Password" error={loginErrors.password}>
            <input
              {...textInputProps('login-password', loginErrors.password)}
              type="password"
              autoComplete="current-password"
              value={loginForm.password}
              onChange={(event) => setLoginForm((current) => ({ ...current, password: event.target.value }))}
            />
          </FormField>
          {loginError ? <ErrorBanner error={loginError} /> : null}
          <button type="submit" className={primaryButtonClass} disabled={loggingIn}>
            {loggingIn ? <Spinner label="Signing in" /> : 'Sign in'}
          </button>
          {auth.user.username ? (
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Logged in as <span className="font-semibold">{auth.user.username}</span>
              {auth.isAuthenticated ? '. Token saved for later requests.' : '. No token is stored.'}
            </p>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">Not signed in.</p>
          )}
        </form>

        <form onSubmit={handleLookup} noValidate className={`${cardClass} space-y-4`}>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Lookup user</h2>
          <FormField id="lookup-user-id" label="User ID" error={lookupError} hint="GET /users/{id} returns the email as plain text.">
            <input
              {...textInputProps('lookup-user-id', lookupError)}
              inputMode="numeric"
              value={lookupId}
              onChange={(event) => setLookupId(event.target.value)}
            />
          </FormField>
          {lookupApi.error ? <ErrorBanner error={lookupApi.error} notFoundMessage="No user found for that id." /> : null}
          <button type="submit" className={primaryButtonClass} disabled={lookupApi.loading}>
            {lookupApi.loading ? <Spinner label="Looking up" /> : 'Look up'}
          </button>
          {email ? (
            <p className="rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-950">
              <span className="text-slate-500">Email </span>
              <span className="font-semibold text-slate-900 dark:text-white">{email}</span>
            </p>
          ) : null}
        </form>
      </div>
    </div>
  )
}
