export const CONSTANTS = {
  // Pagination
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,

  // Task
  TASK_CODE_PREFIX: 'TSK',
  INVOICE_PREFIX: 'INV',

  // Files
  ALLOWED_FILE_TYPES: [
    'image/jpeg',
    'image/png',
    'image/gif',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ],

  // Email Templates
  EMAIL_TEMPLATES: {
    TASK_ASSIGNED: 'task-assigned',
    TASK_COMPLETED: 'task-completed',
    EXPENSE_APPROVED: 'expense-approved',
    EXPENSE_REJECTED: 'expense-rejected',
    LEAVE_APPROVED: 'leave-approved',
    LEAVE_REJECTED: 'leave-rejected',
    INVOICE_SENT: 'invoice-sent',
  },

  // Roles
  ROLES: {
    SUPER_ADMIN: 'SUPER_ADMIN',
    ADMIN: 'ADMIN',
    EMPLOYEE: 'EMPLOYEE',
    CLIENT: 'CLIENT',
  },

  // Permissions Matrix
  PERMISSIONS: {
    SUPER_ADMIN: [
      'manage:all',
      'manage:finance',
      'manage:employees',
      'approve:expenses',
      'view:analytics',
      'configure:automations',
    ],
    ADMIN: [
      'manage:tasks',
      'manage:clients',
      'view:reports',
      'approve:leaves',
      'submit:expenses',
      'view:analytics',
    ],
    EMPLOYEE: [
      'view:own-tasks',
      'update:own-tasks',
      'upload:files',
      'log:hours',
      'request:leave',
    ],
    CLIENT: [
      'view:own-tasks',
      'view:own-payments',
      'download:reports',
      'access:final-files',
    ],
  },
} as const;

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export const ERROR_MESSAGES = {
  UNAUTHORIZED: 'Unauthorized access',
  FORBIDDEN: 'Forbidden: Insufficient permissions',
  NOT_FOUND: 'Resource not found',
  VALIDATION_ERROR: 'Validation error',
  INTERNAL_ERROR: 'Internal server error',
  INVALID_CREDENTIALS: 'Invalid credentials',
  EMAIL_ALREADY_EXISTS: 'Email already exists',
  INVALID_TOKEN: 'Invalid or expired token',
  USER_NOT_FOUND: 'User not found',
  TASK_NOT_FOUND: 'Task not found',
  CLIENT_NOT_FOUND: 'Client not found',
  EMPLOYEE_NOT_FOUND: 'Employee not found',
} as const;
