export interface SecurityPolicy {
  id: string;
  name: string;
  description: string;
  isEnabled: boolean;
  rules: SecurityRule[];
  createdAt: Date;
  updatedAt: Date;
}

export interface SecurityRule {
  id: string;
  type: 'url_block' | 'content_filter' | 'download_restriction' | 'script_block' | 'custom';
  pattern: string;
  action: 'block' | 'warn' | 'allow' | 'redirect';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  isEnabled: boolean;
}

export interface ThreatDetection {
  id: string;
  type: 'malware' | 'phishing' | 'suspicious_download' | 'unsafe_script' | 'data_leak';
  url: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  detectedAt: Date;
  isResolved: boolean;
  action: string;
}

export interface PrivacySettings {
  blockTrackers: boolean;
  blockAds: boolean;
  blockCookies: 'all' | 'third_party' | 'none';
  blockFingerprinting: boolean;
  enableDNT: boolean; // Do Not Track
  clearDataOnExit: boolean;
  incognitoMode: boolean;
  vpnEnabled: boolean;
  customDNS?: string;
}

export interface SecurityManager {
  // Policy management
  createPolicy(policy: Omit<SecurityPolicy, 'id' | 'createdAt' | 'updatedAt'>): Promise<SecurityPolicy>;
  updatePolicy(policyId: string, updates: Partial<SecurityPolicy>): Promise<void>;
  deletePolicy(policyId: string): Promise<void>;
  getPolicy(policyId: string): Promise<SecurityPolicy | null>;
  getAllPolicies(): Promise<SecurityPolicy[]>;
  
  // Rule management
  addRule(policyId: string, rule: Omit<SecurityRule, 'id'>): Promise<SecurityRule>;
  updateRule(ruleId: string, updates: Partial<SecurityRule>): Promise<void>;
  deleteRule(ruleId: string): Promise<void>;
  
  // URL and content checking
  checkUrl(url: string): Promise<{ safe: boolean; threats: ThreatDetection[] }>;
  checkContent(content: string, contentType: string): Promise<{ safe: boolean; issues: string[] }>;
  checkDownload(url: string, filename: string): Promise<{ safe: boolean; warnings: string[] }>;
  
  // Privacy controls
  getPrivacySettings(): Promise<PrivacySettings>;
  updatePrivacySettings(settings: Partial<PrivacySettings>): Promise<void>;
  
  // Threat monitoring
  getThreatHistory(): Promise<ThreatDetection[]>;
  resolveThreat(threatId: string): Promise<void>;
  
  // Events
  onThreatDetected(callback: (threat: ThreatDetection) => void): void;
  onPolicyViolation(callback: (violation: any) => void): void;
}

export interface CertificateInfo {
  subject: string;
  issuer: string;
  validFrom: Date;
  validTo: Date;
  fingerprint: string;
  isValid: boolean;
  isTrusted: boolean;
  chain: string[];
}

export interface SecurityAudit {
  id: string;
  url: string;
  timestamp: Date;
  certificate?: CertificateInfo;
  securityHeaders: Record<string, string>;
  mixedContent: boolean;
  insecureRequests: string[];
  vulnerabilities: string[];
  score: number; // 0-100
  recommendations: string[];
}

export interface ContentSecurityPolicy {
  directives: Record<string, string[]>;
  reportUri?: string;
  reportOnly: boolean;
}

// Security utilities
export const securityUtils = {
  isSecureUrl: (url: string): boolean => {
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'https:' || parsed.protocol === 'wss:';
    } catch {
      return false;
    }
  },
  
  extractDomain: (url: string): string => {
    try {
      return new URL(url).hostname;
    } catch {
      return '';
    }
  },
  
  isPrivateIP: (ip: string): boolean => {
    const privateRanges = [
      /^10\./,
      /^172\.(1[6-9]|2[0-9]|3[01])\./,
      /^192\.168\./,
      /^127\./,
      /^::1$/,
      /^fc00:/,
      /^fe80:/,
    ];
    return privateRanges.some(range => range.test(ip));
  },
  
  generateCSPHeader: (policy: ContentSecurityPolicy): string => {
    const directives = Object.entries(policy.directives)
      .map(([key, values]) => `${key} ${values.join(' ')}`)
      .join('; ');
    
    return policy.reportOnly 
      ? `Content-Security-Policy-Report-Only: ${directives}`
      : `Content-Security-Policy: ${directives}`;
  },
  
  sanitizeInput: (input: string): string => {
    return input
      .replace(/[<>&"']/g, (match) => {
        const entities: Record<string, string> = {
          '<': '&lt;',
          '>': '&gt;',
          '&': '&amp;',
          '"': '&quot;',
          "'": '&#x27;',
        };
        return entities[match] || match;
      });
  },
  
  hashPassword: async (password: string): Promise<string> => {
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  },
  
  generateSecureToken: (length: number = 32): string => {
    const array = new Uint8Array(length);
    crypto.getRandomValues(array);
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
  },
};

// Default security policies
export const DEFAULT_SECURITY_POLICIES: Omit<SecurityPolicy, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    name: 'Malware Protection',
    description: 'Blocks known malware and suspicious downloads',
    isEnabled: true,
    rules: [
      {
        id: 'malware-1',
        type: 'url_block',
        pattern: '*.malware-example.com',
        action: 'block',
        severity: 'critical',
        description: 'Block known malware domains',
        isEnabled: true,
      },
    ],
  },
  {
    name: 'Phishing Protection',
    description: 'Protects against phishing attempts',
    isEnabled: true,
    rules: [
      {
        id: 'phishing-1',
        type: 'url_block',
        pattern: '*phishing*',
        action: 'warn',
        severity: 'high',
        description: 'Warn about potential phishing sites',
        isEnabled: true,
      },
    ],
  },
  {
    name: 'Safe Browsing',
    description: 'General safe browsing protections',
    isEnabled: true,
    rules: [
      {
        id: 'safe-1',
        type: 'script_block',
        pattern: 'eval\\(',
        action: 'block',
        severity: 'medium',
        description: 'Block dangerous JavaScript eval() calls',
        isEnabled: true,
      },
    ],
  },
];

// Default privacy settings
export const DEFAULT_PRIVACY_SETTINGS: PrivacySettings = {
  blockTrackers: true,
  blockAds: true,
  blockCookies: 'third_party',
  blockFingerprinting: true,
  enableDNT: true,
  clearDataOnExit: false,
  incognitoMode: false,
  vpnEnabled: false,
};

// Security headers to check
export const SECURITY_HEADERS = [
  'Strict-Transport-Security',
  'Content-Security-Policy',
  'X-Frame-Options',
  'X-Content-Type-Options',
  'Referrer-Policy',
  'Permissions-Policy',
  'Cross-Origin-Embedder-Policy',
  'Cross-Origin-Opener-Policy',
  'Cross-Origin-Resource-Policy',
] as const;

export type SecurityHeader = typeof SECURITY_HEADERS[number];