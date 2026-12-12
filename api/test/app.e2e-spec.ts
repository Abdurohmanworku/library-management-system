import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('App (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });
  afterAll(() => app.close());

  it('GET / responds (the service is up)', () => request(app.getHttpServer()).get('/').expect(200));

  it('unknown routes return 404', () => request(app.getHttpServer()).get('/does-not-exist').expect(404));

  it('public catalog routes need no token', async () => {
    await request(app.getHttpServer()).get('/books').expect(200);
    await request(app.getHttpServer()).get('/genres').expect(200);
    await request(app.getHttpServer()).get('/spaces').expect(200);
  });
});