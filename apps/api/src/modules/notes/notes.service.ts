import { Injectable, HttpStatus } from '@nestjs/common';
import type { CreateNoteDto, UpdateNoteDto } from '@repo/shared';
import { NoteResponseDto } from '@repo/shared';
import { PrismaService } from '../shared/prisma.service';
import { SimpleErr } from '../../errors/err';

@Injectable()
export class NotesService {
  constructor(private prisma: PrismaService) {}

  async list(userId: string): Promise<NoteResponseDto[]> {
    const notes = await this.prisma.note.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return notes.map((note) => new NoteResponseDto(note));
  }

  async getById(userId: string, id: string): Promise<NoteResponseDto> {
    const note = await this.prisma.note.findFirst({ where: { id, userId } });
    if (!note) {
      throw SimpleErr('Note not found', HttpStatus.NOT_FOUND);
    }
    return new NoteResponseDto(note);
  }

  async create(userId: string, dto: CreateNoteDto): Promise<NoteResponseDto> {
    const note = await this.prisma.note.create({
      data: { title: dto.title, body: dto.body, userId },
    });
    return new NoteResponseDto(note);
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateNoteDto,
  ): Promise<NoteResponseDto> {
    await this.getById(userId, id); // ownership check (throws 404 otherwise)
    const note = await this.prisma.note.update({ where: { id }, data: dto });
    return new NoteResponseDto(note);
  }

  async remove(userId: string, id: string): Promise<{ id: string }> {
    await this.getById(userId, id); // ownership check (throws 404 otherwise)
    await this.prisma.note.delete({ where: { id } });
    return { id };
  }
}
