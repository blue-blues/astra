export interface AIProvider {
  name: string;
  type: 'openai' | 'anthropic' | 'local' | 'custom';
  apiKey?: string;
  baseUrl?: string;
  model: string;
  isEnabled: boolean;
}

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

export interface AIConversation {
  id: string;
  title: string;
  messages: AIMessage[];
  createdAt: Date;
  updatedAt: Date;
  tabId?: string;
}

export interface AIAgent {
  id: string;
  name: string;
  description: string;
  capabilities: string[];
  isActive: boolean;
  config: Record<string, any>;
}

export interface AITask {
  id: string;
  type: 'search' | 'summarize' | 'extract' | 'analyze' | 'custom';
  input: string;
  output?: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  progress?: number;
  error?: string;
  createdAt: Date;
  completedAt?: Date;
}

// AI Service Interface
export interface AIService {
  sendMessage(message: string, conversationId?: string): Promise<AIMessage>;
  createConversation(title?: string): Promise<AIConversation>;
  getConversation(id: string): Promise<AIConversation | null>;
  deleteConversation(id: string): Promise<void>;
  listConversations(): Promise<AIConversation[]>;
  
  // Provider management
  addProvider(provider: AIProvider): Promise<void>;
  removeProvider(providerId: string): Promise<void>;
  updateProvider(providerId: string, updates: Partial<AIProvider>): Promise<void>;
  listProviders(): Promise<AIProvider[]>;
  
  // Agent management
  createAgent(agent: Omit<AIAgent, 'id'>): Promise<AIAgent>;
  updateAgent(agentId: string, updates: Partial<AIAgent>): Promise<void>;
  deleteAgent(agentId: string): Promise<void>;
  listAgents(): Promise<AIAgent[]>;
  
  // Task execution
  executeTask(task: Omit<AITask, 'id' | 'status' | 'createdAt'>): Promise<AITask>;
  getTask(taskId: string): Promise<AITask | null>;
  cancelTask(taskId: string): Promise<void>;
  listTasks(): Promise<AITask[]>;
}

// Default AI providers configuration
export const DEFAULT_AI_PROVIDERS: AIProvider[] = [
  {
    name: 'OpenAI GPT-3.5',
    type: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-3.5-turbo',
    isEnabled: false,
  },
  {
    name: 'OpenAI GPT-4',
    type: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4',
    isEnabled: false,
  },
  {
    name: 'Anthropic Claude',
    type: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    model: 'claude-3-sonnet-20240229',
    isEnabled: false,
  },
  {
    name: 'Local AI',
    type: 'local',
    baseUrl: 'http://localhost:11434',
    model: 'llama2',
    isEnabled: true,
  },
];

// AI utility functions
export const aiUtils = {
  generateId: (): string => {
    return `ai_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  },
  
  formatMessage: (content: string, role: AIMessage['role'] = 'user'): Omit<AIMessage, 'id' | 'timestamp'> => ({
    role,
    content,
  }),
  
  estimateTokens: (text: string): number => {
    // Rough estimation: ~4 characters per token
    return Math.ceil(text.length / 4);
  },
  
  truncateText: (text: string, maxLength: number = 1000): string => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength - 3) + '...';
  },
  
  sanitizeInput: (input: string): string => {
    return input.trim().replace(/\s+/g, ' ');
  },
};

// AI prompt templates
export const AI_PROMPTS = {
  SUMMARIZE_PAGE: `Please provide a concise summary of the following webpage content. Focus on the main points and key information:

{content}

Summary:`,

  EXTRACT_INFO: `Extract the following information from the webpage content:
- Main topic/subject
- Key facts or data points
- Important dates or numbers
- Contact information (if any)
- Links or references

Content:
{content}

Extracted Information:`,

  ANSWER_QUESTION: `Based on the following webpage content, please answer this question: {question}

Content:
{content}

Answer:`,

  SEARCH_ASSISTANCE: `Help me search for information about: {query}

Please suggest:
1. Better search terms or keywords
2. Specific websites or sources to check
3. Related topics to explore

Suggestions:`,
};
