export enum UserRole {
  SUPER_ADMIN = "SuperAdmin",
  ADMIN = "Admin",
  EMPLOYEE = "Employee",
  CLIENT = "Client",
}

export enum ClientType {
  B2B = "B2B",
  B2C = "B2C",
}

export enum TaskStatus {
  PENDING = "Pending",
  IN_PROGRESS = "InProgress",
  IN_REVIEW = "InReview",
  COMPLETED = "Completed",
  ON_HOLD = "OnHold",
  CANCELLED = "Cancelled",
}

export enum TaskType {
  WEBSITE = "Website",
  MOBILE_APP = "MobileApp",
  SEO = "SEO",
  CONTENT = "Content",
  DESIGN = "Design",
  CONSULTING = "Consulting",
  OTHER = "Other",
}

export enum PaymentMethod {
  BANK_TRANSFER = "BankTransfer",
  CREDIT_CARD = "CreditCard",
  PAYPAL = "PayPal",
  CASH = "Cash",
  CHECK = "Check",
  OTHER = "Other",
}

export enum InvoiceStatus {
  DRAFT = "Draft",
  SENT = "Sent",
  PAID = "Paid",
  OVERDUE = "Overdue",
  CANCELLED = "Cancelled",
}

export enum ExpenseStatus {
  PENDING = "Pending",
  APPROVED = "Approved",
  REJECTED = "Rejected",
}

export enum ExpenseCategory {
  OFFICE = "Office",
  TRAVEL = "Travel",
  MARKETING = "Marketing",
  SALARIES = "Salaries",
  UTILITIES = "Utilities",
  SOFTWARE = "Software",
  HARDWARE = "Hardware",
  OTHER = "Other",
}

export enum FileKind {
  INITIAL = "initial",
  DRAFT = "draft",
  FINAL = "final",
}

export enum MarketingChannel {
  GOOGLE_ADS = "GoogleAds",
  FACEBOOK = "Facebook",
  INSTAGRAM = "Instagram",
  LINKEDIN = "LinkedIn",
  EMAIL = "Email",
  SEO = "SEO",
  CONTENT = "Content",
  OTHER = "Other",
}
