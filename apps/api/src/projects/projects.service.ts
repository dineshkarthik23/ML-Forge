import { Injectable } from '@nestjs/common';
import { db } from '../prisma/db.js';

@Injectable()
export class ProjectsService {
  async create(name: string, userId: number) {
    return db.orm.public.Project.create({
      name,
      userId,
    });
  }

  async findAll() {
    return db.orm.public.Project.all();
  }

  async findOne(id: number) {
    return db.orm.public.Project
      .where({ id })
      .first();
  }

  async remove(id: number) {
    return db.orm.public.Project
      .where({ id })
      .delete();
  }
}