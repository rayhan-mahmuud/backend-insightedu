import { FastifyReply } from 'fastify';
import { AuthenticatedRequest } from '@/types';
import { ClientsService } from './clients.service';
import { HTTP_STATUS } from '@/config/constants';
import { CreateClientInput, UpdateClientInput, ClientQueryInput } from './clients.schema';

export class ClientsController {
  constructor(private clientsService: ClientsService) {}

  async createClient(request: AuthenticatedRequest, reply: FastifyReply) {
    const data = request.body as CreateClientInput;
    const client = await this.clientsService.createClient(data);

    return reply.code(HTTP_STATUS.CREATED).send({
      success: true,
      message: 'Client created successfully',
      data: client,
    });
  }

  async getClients(request: AuthenticatedRequest, reply: FastifyReply) {
    const query = request.query as ClientQueryInput;
    const result = await this.clientsService.getClients(query);

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  }

  async getClientById(request: AuthenticatedRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const client = await this.clientsService.getClientById(id);

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      data: client,
    });
  }

  async updateClient(request: AuthenticatedRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const data = request.body as UpdateClientInput;
    const client = await this.clientsService.updateClient(id, data);

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      message: 'Client updated successfully',
      data: client,
    });
  }

  async deleteClient(request: AuthenticatedRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    await this.clientsService.deleteClient(id);

    return reply.code(HTTP_STATUS.NO_CONTENT).send();
  }

  async getClientBalance(request: AuthenticatedRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const balance = await this.clientsService.getClientBalance(id);

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      data: balance,
    });
  }

  async getClientStatements(request: AuthenticatedRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const { startDate, endDate } = request.query as {
      startDate?: string;
      endDate?: string;
    };

    const statements = await this.clientsService.getClientStatements(
      id,
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined
    );

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      data: statements,
    });
  }

  async getClientTasks(request: AuthenticatedRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const query = request.query as any;
    const result = await this.clientsService.getClientTasks(id, query);

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  }
}
