import nodemailer, { Transporter } from 'nodemailer';
import env from '@/config/env';
import logger from './logger';

class EmailService {
  private transporter: Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASSWORD,
      },
    });
  }

  async sendEmail(to: string, subject: string, html: string) {
    try {
      const info = await this.transporter.sendMail({
        from: env.EMAIL_FROM,
        to,
        subject,
        html,
      });

      logger.info(`Email sent: ${info.messageId}`);
      return info;
    } catch (error) {
      logger.error(error, 'Email sending failed');
      throw error;
    }
  }

  async sendTaskAssignedEmail(
    to: string,
    taskDetails: { title: string; code: string; deadline?: Date }
  ) {
    const html = `
      <h2>New Task Assigned</h2>
      <p>You have been assigned a new task:</p>
      <ul>
        <li><strong>Task Code:</strong> ${taskDetails.code}</li>
        <li><strong>Title:</strong> ${taskDetails.title}</li>
        ${
          taskDetails.deadline
            ? `<li><strong>Deadline:</strong> ${taskDetails.deadline.toLocaleDateString()}</li>`
            : ''
        }
      </ul>
      <p>Please log in to the system to view more details.</p>
    `;

    return this.sendEmail(to, 'New Task Assigned', html);
  }

  async sendTaskCompletedEmail(to: string, taskDetails: { title: string; code: string }) {
    const html = `
      <h2>Task Completed</h2>
      <p>Your task has been completed:</p>
      <ul>
        <li><strong>Task Code:</strong> ${taskDetails.code}</li>
        <li><strong>Title:</strong> ${taskDetails.title}</li>
      </ul>
      <p>The final files are now available for download.</p>
    `;

    return this.sendEmail(to, `Task Completed - ${taskDetails.code}`, html);
  }

  async sendExpenseDecisionEmail(
    to: string,
    expenseDetails: {
      title: string;
      amount: number;
      status: 'APPROVED' | 'REJECTED';
      reason?: string;
    }
  ) {
    const html = `
      <h2>Expense Request ${expenseDetails.status}</h2>
      <p>Your expense request has been ${expenseDetails.status.toLowerCase()}:</p>
      <ul>
        <li><strong>Title:</strong> ${expenseDetails.title}</li>
        <li><strong>Amount:</strong> $${expenseDetails.amount}</li>
        ${
          expenseDetails.reason
            ? `<li><strong>Reason:</strong> ${expenseDetails.reason}</li>`
            : ''
        }
      </ul>
    `;

    return this.sendEmail(to, `Expense Request ${expenseDetails.status}`, html);
  }

  async sendInvoiceEmail(
    to: string,
    invoiceDetails: {
      invoiceNo: string;
      total: number;
      pdfLink?: string;
    }
  ) {
    const html = `
      <h2>Invoice Generated</h2>
      <p>A new invoice has been generated for you:</p>
      <ul>
        <li><strong>Invoice No:</strong> ${invoiceDetails.invoiceNo}</li>
        <li><strong>Total Amount:</strong> $${invoiceDetails.total}</li>
      </ul>
      ${
        invoiceDetails.pdfLink
          ? `<p><a href="${invoiceDetails.pdfLink}">Download Invoice PDF</a></p>`
          : ''
      }
    `;

    return this.sendEmail(to, `Invoice ${invoiceDetails.invoiceNo}`, html);
  }

  async sendLeaveDecisionEmail(
    to: string,
    leaveDetails: {
      type: string;
      startDate: Date;
      endDate: Date;
      status: 'APPROVED' | 'REJECTED';
    }
  ) {
    const html = `
      <h2>Leave Request ${leaveDetails.status}</h2>
      <p>Your leave request has been ${leaveDetails.status.toLowerCase()}:</p>
      <ul>
        <li><strong>Type:</strong> ${leaveDetails.type}</li>
        <li><strong>From:</strong> ${leaveDetails.startDate.toLocaleDateString()}</li>
        <li><strong>To:</strong> ${leaveDetails.endDate.toLocaleDateString()}</li>
      </ul>
    `;

    return this.sendEmail(to, `Leave Request ${leaveDetails.status}`, html);
  }
}

export default new EmailService();
