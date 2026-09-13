import type { Account, PortalContext } from '../../../types/auth';
export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}
const DEMO_CREDENTIALS: Record<string, string> = {
  "demo": "glide2024!",
  "org_demo": "glide2024!"
};

const ACCOUNTS_KEY = 'glide_accounts';
const SESSION_KEY = 'glide_session';

export interface AccountSession {
  isAuthenticated: boolean;
  accountId: string | null;
}

export interface SessionData {
  activePortal: PortalContext;
  individualSession: AccountSession;
  organisationSession: AccountSession;
}

export const authService = {
  getAccounts(): Account[] {
    try {
      const stored = localStorage.getItem(ACCOUNTS_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  },

  saveAccounts(accounts: Account[]) {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  },

  getSession(): SessionData | null {
    try {
      const stored = localStorage.getItem(SESSION_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        
        // Migration logic for old session format
        if (parsed.accountId !== undefined || parsed.isAuthenticated !== undefined) {
          const accounts = this.getAccounts();
          
          let individualSession = { isAuthenticated: false, accountId: null as string | null };
          let organisationSession = { isAuthenticated: false, accountId: null as string | null };
          
          if (parsed.accountId) {
            const account = accounts.find(a => a.id === parsed.accountId);
            if (account) {
              if (account.accountType === 'individual') {
                individualSession = { isAuthenticated: true, accountId: account.id };
              } else if (account.accountType === 'organisation') {
                organisationSession = { isAuthenticated: true, accountId: account.id };
              }
            }
          } else if (parsed.individualId || parsed.organisationId) {
             if (parsed.individualId) {
                 const account = accounts.find(a => a.id === parsed.individualId);
                 if (account && account.accountType === 'individual') {
                     individualSession = { isAuthenticated: true, accountId: parsed.individualId };
                 }
             }
             if (parsed.organisationId) {
                 const account = accounts.find(a => a.id === parsed.organisationId);
                 if (account && account.accountType === 'organisation') {
                     organisationSession = { isAuthenticated: true, accountId: parsed.organisationId };
                 }
             }
          }
          
          return {
            activePortal: parsed.activePortal || 'individual',
            individualSession,
            organisationSession
          };
        }
        
        // Validate new session format against accounts
        const accounts = this.getAccounts();
        if (parsed.individualSession?.accountId) {
            const account = accounts.find(a => a.id === parsed.individualSession.accountId);
            if (!account || account.accountType !== 'individual') {
                parsed.individualSession = { isAuthenticated: false, accountId: null };
            }
        }
        if (parsed.organisationSession?.accountId) {
            const account = accounts.find(a => a.id === parsed.organisationSession.accountId);
            if (!account || account.accountType !== 'organisation') {
                parsed.organisationSession = { isAuthenticated: false, accountId: null };
            }
        }
        
        return parsed;
      }
    } catch (e) {
      console.error('Failed to parse auth session', e);
    }
    return null;
  },

  saveSession(session: SessionData) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  },

  clearSession() {
    localStorage.removeItem(SESSION_KEY);
  },

  async initializeDemoAccounts() {
    const accounts = this.getAccounts();
    if (accounts.length === 0) {
      const newAccounts: Account[] = [];
      for (const [username, password] of Object.entries(DEMO_CREDENTIALS)) {
        const passwordHash = await hashPassword(password as string);
        newAccounts.push({
          id: `demo_${username}`,
          username: username.toLowerCase(),
          passwordHash,
          createdAt: new Date().toISOString(),
          accountType: 'individual',
        });
      }
      this.saveAccounts(newAccounts);
    }
  },

  hasAccessToPortal(accountId: string, context: PortalContext): boolean {
    const accounts = this.getAccounts();
    const account = accounts.find(a => a.id === accountId);
    if (!account) return false;
    
    return account.accountType === context;
  },

  async login(username: string, passwordUnHashed: string, context: PortalContext) {
    const accounts = this.getAccounts();
    const normalizedUsername = username.toLowerCase();
    const account = accounts.find(a => a.username === normalizedUsername);
    
    if (!account) {
      return { success: false, error: "Invalid username or password." };
    }

    if (account.accountType !== context) {
      return { success: false, error: `This account is not a valid ${context} account.` };
    }

    const inputHash = await hashPassword(passwordUnHashed);
    if (account.passwordHash !== inputHash) {
      return { success: false, error: "Invalid username or password." };
    }

    return { success: true, accountId: account.id, account };
  },

  async createAccount(username: string, passwordUnHashed: string, context: PortalContext) {
    const accounts = this.getAccounts();
    const normalizedUsername = username.toLowerCase();
    
    if (accounts.some(a => a.username === normalizedUsername)) {
      return { success: false, error: "An account with this username already exists." };
    }

    const passwordHash = await hashPassword(passwordUnHashed);
    const newAccount: Account = {
      id: crypto.randomUUID(),
      username: normalizedUsername,
      passwordHash,
      createdAt: new Date().toISOString(),
      accountType: context,
    };

    accounts.push(newAccount);
    this.saveAccounts(accounts);
    
    return { success: true, accountId: newAccount.id, account: newAccount };
  }
};
