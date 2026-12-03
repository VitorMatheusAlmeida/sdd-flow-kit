# Worked example — the set of modules every example comes from

## 1. Principle

Every example in the `modulos-backend` and `clean-code` skills comes from **this** fictional domain — courses, lessons and enrollments —, written out in full and consistent with itself. In the `modulos-backend` pieces, the **good** example is a snippet from this file, and the **bad** one is a variation of it with the defect in plain sight. In the `clean-code` pieces, the snippet is small and may not be here, but it uses this domain, these names and these conventions. No example comes from a real project.

## 2. Why

The agent copies an example more strongly than it obeys text. An example taken from a real project carries what is accidental there (a name outside the pattern, an exception that only made sense in that case) and ties the ruler to the state of that code. With a single, fictional, consistent worked example, the example and the rule never contradict each other, and the code of the open project stays what it should be: **measured** against the ruler, never copied.

## 3. Example

### Conventions the worked example fixes

- **Language:** identifiers, folders and files in **English**; messages that reach the user, Swagger text and comments in **pt-BR**.
- **Error:** the service throws the right `HttpException`, with the concept's message. The repository does not catch ORM errors; a database constraint violation (uniqueness, foreign key, a record that vanished between read and write) goes to the **global filter** in `core/`, which answers with a **generic** status and message. When the sentence needs to name the concept, the service checks first and the database constraint stays as a safety net.
- **`null`:** only the repository returns `T | null`, on the read by id. The service turns it into an exception on the next line; from there on, `null` does not circulate as an error signal.
- **Prisma:** only `*.repository.ts` and `adapters/**` import the client and the `Prisma.*` types. The repository exposes its own types (`CourseChanges`, `LessonOrder`) to the service.
- **Cache:** only exists where measurement showed pain. It lives in the **repository of the table owner**, behind the `CacheStore` interface of `core/cache`, and the same repository invalidates it in its own writes. Absence is not cached. Whoever consumes the data through a port gets the cache without knowing about it.
- **Slow work outside the request:** goes to a queue (BullMQ, same Redis), with a payload of ids only and a deterministic `jobId`. The queue's entry point is `<modulo>.jobs.ts`, which receives and delegates to the service, like the controller.

### Tree

```text
src/core/
├── cache/
│   ├── cache.module.ts                   Redis via @nestjs/cache-manager + @keyv/redis
│   ├── cache-store.ts                    the interface the repositories use, and the token
│   └── keyv-cache-store.ts               the implementation: single-flight, TTL with jitter, does not cache absence
├── queue/
│   └── queue.module.ts                   BullMQ connection to the same Redis
└── mail/
    └── mailer.ts                         the e-mail sending interface, and the token
src/modules/
├── courses/                              module with a submodule
│   ├── courses.module.ts
│   ├── courses.controller.ts
│   ├── courses.service.ts
│   ├── courses.repository.ts
│   ├── dto/
│   │   ├── create-course.dto.ts
│   │   ├── update-course.dto.ts
│   │   └── find-courses.dto.ts
│   ├── adapters/
│   │   └── course-catalog.adapter.ts     implements the port that enrollments declares
│   └── lessons/                          submodule: the parent calls the child
│       ├── lessons.module.ts
│       ├── lessons.controller.ts
│       ├── lessons.service.ts
│       ├── lessons.repository.ts
│       └── dto/
│           ├── create-lesson.dto.ts
│           └── reorder-lessons.dto.ts
└── enrollments/                          client module: needs data from courses
    ├── enrollments.module.ts
    ├── enrollments.controller.ts
    ├── enrollments.service.ts
    ├── enrollments.repository.ts
    ├── enrollments.jobs.ts               non-HTTP entry point: the enrollment e-mail queue
    ├── enrollments.tokens.ts
    ├── ports/
    │   └── course-catalog.provider.ts
    └── dto/
        ├── create-enrollment.dto.ts
        └── find-enrollments.dto.ts
```

`courses` has no `.tokens.ts` because it declares no port: the file exists when the module **consumes** something through a port.

### Schema

```prisma
model Course {
  id          Int          @id @default(autoincrement())
  title       String       @db.VarChar(120)
  description String?
  isPublished Boolean      @default(false)
  priceCents  Int
  lessons     Lesson[]
  enrollments Enrollment[]
  createdAt   DateTime     @default(now()) @db.Timestamptz(3)
  updatedAt   DateTime     @updatedAt @db.Timestamptz(3)

  @@map("courses")
}

model Lesson {
  id              Int               @id @default(autoincrement())
  title           String            @db.VarChar(120)
  position        Int
  durationMinutes Int
  courseId        Int
  course          Course            @relation(fields: [courseId], references: [id], onDelete: Restrict)
  completions     CompletedLesson[]
  createdAt       DateTime          @default(now()) @db.Timestamptz(3)
  updatedAt       DateTime          @updatedAt @db.Timestamptz(3)

  @@unique([courseId, position])
  @@map("lessons")
}

enum EnrollmentStatus {
  ACTIVE
  CANCELLED
}

model Enrollment {
  id                 Int               @id @default(autoincrement())
  /// @pessoal finalidade: contact about the course
  studentEmail       String            @db.VarChar(254)
  /// @sensivel finalidade: adapting the lessons (health data) — encrypted by the FieldCipher
  accessibilityNeeds String?
  /// snapshot: the course price at the moment of enrollment; never updated
  priceCents         Int
  status             EnrollmentStatus  @default(ACTIVE)
  courseId           Int
  course             Course            @relation(fields: [courseId], references: [id], onDelete: Restrict)
  completions        CompletedLesson[]
  createdAt          DateTime          @default(now()) @db.Timestamptz(3)
  updatedAt          DateTime          @updatedAt @db.Timestamptz(3)

  @@unique([courseId, studentEmail])
  @@map("enrollments")
}

/// Join table with payload, owner: enrollments. The lesson belongs to another owner: the FK exists, the navigation does not.
model CompletedLesson {
  enrollmentId Int
  lessonId     Int
  completedAt  DateTime   @default(now()) @db.Timestamptz(3)
  enrollment   Enrollment @relation(fields: [enrollmentId], references: [id], onDelete: Cascade)
  lesson       Lesson     @relation(fields: [lessonId], references: [id], onDelete: Restrict)

  @@id([enrollmentId, lessonId])
  @@index([lessonId])
  @@map("completed_lessons")
}

/// Insert-only, owner: enrollments. No FK: ids as values, before and after as snapshots.
model EnrollmentAudit {
  id           Int      @id @default(autoincrement())
  enrollmentId Int
  action       String   @db.VarChar(40)
  actorId      Int?     // null: enrollment made by the student themselves, without an account
  before       Json?
  after        Json
  at           DateTime @default(now()) @db.Timestamptz(3)

  @@index([enrollmentId])
  @@map("enrollment_audit")
}
```

Owners: `courses` owns `courses`; `courses/lessons` owns `lessons`; `enrollments` owns `enrollments`, `completed_lessons` and `enrollment_audit`.

### `core/` — what the modules use

```ts
// core/cache/cache-store.ts — the interface is ours; Redis is a detail behind it
export interface CacheStore {
  getOrLoad<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T>;
  invalidate(...keys: string[]): Promise<void>;
}

export const CACHE_STORE = Symbol('CacheStore');
```

```ts
// core/cache/keyv-cache-store.ts
@Injectable()
export class KeyvCacheStore implements CacheStore {
  private readonly inFlight = new Map<string, Promise<unknown>>();

  constructor(@Inject(CACHE_MANAGER) private readonly cache: Cache) {}

  async getOrLoad<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
    const cached = await this.cache.get<T>(key);
    if (cached !== undefined) return cached;

    const pending = this.inFlight.get(key) ?? this.loadAndStore(key, ttlMs, load);
    this.inFlight.set(key, pending);
    return pending as Promise<T>;
  }

  async invalidate(...keys: string[]) {
    await Promise.all(keys.map((key) => this.cache.del(key)));
  }

  private async loadAndStore<T>(key: string, ttlMs: number, load: () => Promise<T>) {
    try {
      const value = await load();
      if (value !== null && value !== undefined) await this.cache.set(key, value, this.computeTtl(ttlMs));
      return value;
    } finally {
      this.inFlight.delete(key);
    }
  }

  private computeTtl(ttlMs: number) {
    // ±10%: keys written together do not expire together and do not take the database down at the same time.
    return Math.round(ttlMs * (0.9 + Math.random() * 0.2));
  }
}
```

`inFlight` is the *single-flight*: simultaneous requests for the same missing key wait for a single load, instead of each one going to the database. It holds per instance; with several instances, the same idea requires a lock in Redis (`SET … NX`). Absence does not go into the cache: a course created later cannot stay "nonexistent" until the key expires.

```ts
// core/cache/cache.module.ts
@Global()
@Module({
  imports: [
    CacheModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        stores: [createKeyv(`redis://${config.getOrThrow('REDIS_HOST')}:${config.getOrThrow('REDIS_PORT')}`)],
      }),
    }),
  ],
  providers: [{ provide: CACHE_STORE, useClass: KeyvCacheStore }],
  exports: [CACHE_STORE],
})
export class AppCacheModule {}
```

```ts
// core/queue/queue.module.ts
@Global()
@Module({
  imports: [
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: { host: config.getOrThrow('REDIS_HOST'), port: Number(config.getOrThrow('REDIS_PORT')) },
        defaultJobOptions: { attempts: 5, backoff: { type: 'exponential', delay: 2000 }, removeOnComplete: 1000 },
      }),
    }),
  ],
})
export class AppQueueModule {}
```

```ts
// core/mail/mailer.ts
export interface Mailer {
  send(message: { to: string; template: string; data: Record<string, string> }): Promise<void>;
}

export const MAILER = Symbol('Mailer');
```

```ts
// core/crypto/field-cipher.ts — @sensivel field encrypted in the application; the key comes from the environment, never from the database
export interface FieldCipher {
  encrypt(plain: string): string; // AES-256-GCM, with the key id as a prefix
  decrypt(stored: string): string;
}

export const FIELD_CIPHER = Symbol('FieldCipher');
```

### `courses/` — the parent module

```ts
// courses/courses.module.ts
@Module({
  imports: [LessonsModule],
  controllers: [CoursesController],
  providers: [
    CoursesService,
    CoursesRepository,
    { provide: COURSE_CATALOG_PROVIDER, useClass: CourseCatalogDbAdapter },
  ],
  exports: [COURSE_CATALOG_PROVIDER],
})
export class CoursesModule {}
```

```ts
// courses/courses.controller.ts
@UseGuards(AccessTokenGuard)
@ApiTags('Courses')
@Controller('courses')
export class CoursesController {
  constructor(private readonly service: CoursesService) {}

  @Get()
  @ApiOperation({ summary: 'Listar cursos' })
  @ApiResponse({ status: 200, description: 'Página de cursos.' })
  async findAll(@Query() query: FindCoursesDto) {
    return this.service.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalhar curso, com as aulas' })
  @ApiResponse({ status: 200, description: 'Curso retornado.' })
  @ApiResponse({ status: 404, description: 'Curso não encontrado.' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Criar curso (nasce não publicado)' })
  @ApiResponse({ status: 201, description: 'Curso criado.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos.' })
  async create(@Body() dto: CreateCourseDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Alterar curso' })
  @ApiResponse({ status: 200, description: 'Curso alterado.' })
  @ApiResponse({ status: 404, description: 'Curso não encontrado.' })
  @ApiResponse({ status: 409, description: 'O curso foi alterado por outra pessoa desde a leitura.' })
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCourseDto) {
    return this.service.update(id, dto);
  }

  @Post(':id/publish')
  @ApiOperation({ summary: 'Publicar curso' })
  @ApiResponse({ status: 200, description: 'Curso publicado.' })
  @ApiResponse({ status: 404, description: 'Curso não encontrado.' })
  @ApiResponse({ status: 422, description: 'Curso já publicado ou sem aulas.' })
  async publish(@Param('id', ParseIntPipe) id: number) {
    return this.service.publish(id);
  }

  @Post(':id/lessons')
  @ApiOperation({ summary: 'Acrescentar aula ao curso' })
  @ApiResponse({ status: 201, description: 'Aula criada.' })
  @ApiResponse({ status: 404, description: 'Curso não encontrado.' })
  @ApiResponse({ status: 409, description: 'Já existe uma aula nesta posição.' })
  async addLesson(@Param('id', ParseIntPipe) id: number, @Body() dto: CreateLessonDto) {
    return this.service.addLesson(id, dto);
  }
}
```

```ts
// courses/courses.service.ts
@Injectable()
export class CoursesService {
  constructor(
    private readonly repository: CoursesRepository,
    private readonly lessonsService: LessonsService,
  ) {}

  async findAll(query: FindCoursesDto) {
    return this.repository.findAll(query);
  }

  async findOne(id: number) {
    const course = await this.repository.findOne(id);
    if (!course) throw new NotFoundException('Curso não encontrado');
    const lessons = await this.lessonsService.findAll(id);
    return { ...course, lessons };
  }

  async findById(id: number) {
    const course = await this.repository.findById(id);
    if (!course) throw new NotFoundException('Curso não encontrado');
    return course;
  }

  async create(dto: CreateCourseDto) {
    return this.repository.create(dto);
  }

  async update(id: number, { expectedUpdatedAt, ...changes }: UpdateCourseDto) {
    await this.findById(id);
    const course = await this.repository.updateIfUnchanged(id, expectedUpdatedAt, changes);
    if (!course) throw new ConflictException('Este curso foi alterado por outra pessoa. Recarregue para ver a versão atual');
    return course;
  }

  async publish(id: number) {
    const course = await this.findById(id);
    this.assertNotPublished(course);
    const lessonCount = await this.lessonsService.countByCourse(id);
    this.assertHasLessons(lessonCount);
    return this.repository.update(id, { isPublished: true });
  }

  async addLesson(courseId: number, dto: CreateLessonDto) {
    await this.findById(courseId);
    return this.lessonsService.create(courseId, dto);
  }

  private assertNotPublished(course: { isPublished: boolean }) {
    if (course.isPublished) throw new UnprocessableEntityException('Este curso já está publicado');
  }

  private assertHasLessons(lessonCount: number) {
    if (lessonCount === 0) throw new UnprocessableEntityException('Um curso precisa de ao menos uma aula para ser publicado');
  }
}
```

```ts
// courses/courses.repository.ts
const COURSE_SUMMARY = {
  id: true,
  title: true,
  isPublished: true,
  updatedAt: true,
} as const satisfies Prisma.CourseSelect;

export type CourseChanges = Partial<Pick<Course, 'title' | 'description' | 'isPublished'>>;

// Measured: findById is in every publication and every enrollment (through the port), and the course changes little.
const COURSE_CACHE_TTL_MS = 10 * 60 * 1000;
const courseCacheKey = (id: number) => `courses:${id}:summary`;

@Injectable()
export class CoursesRepository {
  constructor(
    private readonly db: DatabaseService,
    @Inject(CACHE_STORE) private readonly cache: CacheStore,
  ) {}

  async findAll({ page, pageSize }: FindCoursesDto) {
    const [items, total] = await this.db.$transaction([
      this.db.course.findMany({
        select: COURSE_SUMMARY,
        orderBy: { id: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.db.course.count(),
    ]);
    return { items, total };
  }

  async findOne(id: number) {
    return this.db.course.findUnique({ where: { id }, select: { ...COURSE_SUMMARY, description: true } });
  }

  async findById(id: number) {
    return this.cache.getOrLoad(courseCacheKey(id), COURSE_CACHE_TTL_MS, () =>
      this.db.course.findUnique({ where: { id }, select: COURSE_SUMMARY }),
    );
  }

  async create(data: CreateCourseDto) {
    return this.db.course.create({ data, select: COURSE_SUMMARY });
  }

  async update(id: number, changes: CourseChanges) {
    const course = await this.db.course.update({ where: { id }, data: changes, select: COURSE_SUMMARY });
    await this.cache.invalidate(courseCacheKey(id));
    return course;
  }

  // updatedAt is the version: it only writes if nobody has written since the read. It works because the precision is 3, that of Date.
  async updateIfUnchanged(id: number, expectedUpdatedAt: Date, changes: CourseChanges) {
    const { count } = await this.db.course.updateMany({
      where: { id, updatedAt: expectedUpdatedAt },
      data: { ...changes, updatedAt: new Date() },
    });
    if (count === 0) return null; // someone wrote first: the service answers 409
    await this.cache.invalidate(courseCacheKey(id));
    return this.db.course.findUnique({ where: { id }, select: COURSE_SUMMARY });
  }
}
```

The cache belongs to the owner: only `CoursesRepository` writes to the `courses` table, so only it knows when the key became stale — and it invalidates it in the same operation. The service does not know there is a cache; `findById` still returns `T | null`.

```ts
// courses/adapters/course-catalog.adapter.ts — the owner implements the port the consumer declared
@Injectable()
export class CourseCatalogDbAdapter implements ICourseCatalogProvider {
  constructor(
    private readonly db: DatabaseService,
    private readonly repository: CoursesRepository,
  ) {}

  async isOpenForEnrollment(courseId: number): Promise<boolean> {
    const course = await this.repository.findById(courseId); // the read that already exists, with its cache
    return course?.isPublished === true;
  }

  async findTitles(courseIds: number[]): Promise<Map<number, string>> {
    const courses = await this.db.course.findMany({
      where: { id: { in: courseIds } },
      select: { id: true, title: true },
    });
    return new Map(courses.map((course) => [course.id, course.title]));
  }

  async findPriceCents(courseId: number): Promise<number> {
    const course = await this.db.course.findUniqueOrThrow({ where: { id: courseId }, select: { priceCents: true } });
    return course.priceCents; // the consumer has already confirmed the course exists and is open
  }
}
```

### `courses/lessons/` — the submodule

```ts
// courses/lessons/lessons.module.ts
@Module({
  controllers: [LessonsController],
  providers: [LessonsService, LessonsRepository],
  exports: [LessonsService],
})
export class LessonsModule {}
```

The child exports its own service to the parent: the two are the same aggregate, and there is no port between them.

```ts
// courses/lessons/lessons.controller.ts — only routes that touch just the child's table
@UseGuards(AccessTokenGuard)
@ApiTags('Lessons')
@Controller('lessons')
export class LessonsController {
  constructor(private readonly service: LessonsService) {}

  @Put('order')
  @ApiOperation({ summary: 'Reordenar as aulas de um curso' })
  @ApiResponse({ status: 200, description: 'Aulas na nova ordem.' })
  @ApiResponse({ status: 422, description: 'A lista não traz exatamente as aulas do curso.' })
  async reorder(@Body() dto: ReorderLessonsDto) {
    return this.service.reorder(dto.courseId, dto.lessonIds);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Remover aula (apaga o registro)' })
  @ApiResponse({ status: 200, description: 'Aula removida.' })
  @ApiResponse({ status: 404, description: 'Aula não encontrada.' })
  @ApiResponse({ status: 409, description: 'Aula já concluída por algum aluno.' })
  async delete(@Param('id', ParseIntPipe) id: number) {
    return this.service.delete(id);
  }
}
```

The literal route `order` comes before any parametric route at the same level. Creating a lesson is not here: it needs to know whether the course exists, and that belongs to the parent — the route is `POST /courses/:id/lessons`, and the parent passes the `courseId` as an argument.

```ts
// courses/lessons/lessons.service.ts
@Injectable()
export class LessonsService {
  constructor(private readonly repository: LessonsRepository) {}

  async findAll(courseId: number) {
    return this.repository.findAll(courseId);
  }

  async findById(id: number) {
    const lesson = await this.repository.findById(id);
    if (!lesson) throw new NotFoundException('Aula não encontrada');
    return lesson;
  }

  async countByCourse(courseId: number) {
    return this.repository.countByCourse(courseId);
  }

  async create(courseId: number, dto: CreateLessonDto) {
    await this.assertPositionIsFree(courseId, dto.position);
    return this.repository.create({ ...dto, courseId });
  }

  async reorder(courseId: number, lessonIds: number[]) {
    const lessons = await this.repository.findAll(courseId);
    this.assertSameLessons(lessons, lessonIds);
    await this.repository.applyOrder(this.computeOrder(lessonIds));
    return this.repository.findAll(courseId);
  }

  async delete(id: number) {
    await this.findById(id);
    return this.repository.delete(id);
  }

  private async assertPositionIsFree(courseId: number, position: number) {
    const isTaken = await this.repository.existsAtPosition(courseId, position);
    if (isTaken) throw new ConflictException('Já existe uma aula nesta posição do curso');
  }

  private assertSameLessons(lessons: { id: number }[], lessonIds: number[]) {
    const current = new Set(lessons.map((lesson) => lesson.id));
    const isSameSet = lessonIds.length === current.size && lessonIds.every((id) => current.has(id));
    if (!isSameSet) throw new UnprocessableEntityException('A nova ordem precisa trazer exatamente as aulas do curso');
  }

  private computeOrder(lessonIds: number[]): LessonOrder[] {
    return lessonIds.map((lessonId, index) => ({ lessonId, position: index + 1 }));
  }
}
```

`assertPositionIsFree` exists so the sentence names the concept. The `@@unique([courseId, position])` remains the guarantee: two simultaneous requests pass the check, and the second one falls into the generic filter.

```ts
// courses/lessons/lessons.repository.ts
const LESSON_SUMMARY = {
  id: true,
  title: true,
  position: true,
  durationMinutes: true,
} as const satisfies Prisma.LessonSelect;

export interface NewLesson {
  courseId: number;
  title: string;
  position: number;
  durationMinutes: number;
}

export interface LessonOrder {
  lessonId: number;
  position: number;
}

@Injectable()
export class LessonsRepository {
  constructor(private readonly db: DatabaseService) {}

  async findAll(courseId: number) {
    return this.db.lesson.findMany({ where: { courseId }, select: LESSON_SUMMARY, orderBy: { position: 'asc' } });
  }

  async findById(id: number) {
    return this.db.lesson.findUnique({ where: { id }, select: LESSON_SUMMARY });
  }

  async countByCourse(courseId: number) {
    return this.db.lesson.count({ where: { courseId } });
  }

  async existsAtPosition(courseId: number, position: number) {
    const lesson = await this.db.lesson.findUnique({
      where: { courseId_position: { courseId, position } },
      select: { id: true },
    });
    return lesson !== null;
  }

  async create(data: NewLesson) {
    return this.db.lesson.create({ data, select: LESSON_SUMMARY });
  }

  async applyOrder(order: LessonOrder[]) {
    // Temporary negative positions: @@unique([courseId, position]) does not allow swapping two lessons directly.
    await this.db.$transaction([
      ...order.map(({ lessonId }, index) =>
        this.db.lesson.update({ where: { id: lessonId }, data: { position: -(index + 1) } }),
      ),
      ...order.map(({ lessonId, position }) => this.db.lesson.update({ where: { id: lessonId }, data: { position } })),
    ]);
  }

  async delete(id: number) {
    return this.db.lesson.delete({ where: { id }, select: LESSON_SUMMARY });
  }
}
```

The service computes the plan (`computeOrder`, pure, testable without a database); the repository applies it in a transaction and exports the plan's type. Deleting a lesson already completed by some student hits the `onDelete: Restrict` of `completed_lessons` and becomes the filter's generic 409.

### `enrollments/` — the client module

```ts
// enrollments/ports/course-catalog.provider.ts — leaf file: no imports
export interface ICourseCatalogProvider {
  isOpenForEnrollment(courseId: number): Promise<boolean>;
  findTitles(courseIds: number[]): Promise<Map<number, string>>;
  findPriceCents(courseId: number): Promise<number>;
}
```

```ts
// enrollments/enrollments.tokens.ts — leaf file
export const COURSE_CATALOG_PROVIDER = Symbol('ICourseCatalogProvider');
```

```ts
// enrollments/enrollments.module.ts — imports the owner, which provides and exports the token
@Module({
  imports: [CoursesModule, BullModule.registerQueue({ name: ENROLLMENT_EMAILS_QUEUE })],
  controllers: [EnrollmentsController],
  providers: [EnrollmentsService, EnrollmentsRepository, EnrollmentsJobs],
})
export class EnrollmentsModule {}
```

```ts
// enrollments/enrollments.jobs.ts — non-HTTP entry point: receives and delegates, like the controller
export const ENROLLMENT_EMAILS_QUEUE = 'enrollment-emails';

@Processor(ENROLLMENT_EMAILS_QUEUE)
export class EnrollmentsJobs extends WorkerHost {
  constructor(private readonly service: EnrollmentsService) {
    super();
  }

  async process(job: Job<{ enrollmentId: number }>) {
    await this.service.sendWelcome(job.data.enrollmentId);
  }
}
```

```ts
// enrollments/enrollments.service.ts
@Injectable()
export class EnrollmentsService {
  constructor(
    private readonly repository: EnrollmentsRepository,
    @Inject(COURSE_CATALOG_PROVIDER) private readonly courseCatalog: ICourseCatalogProvider,
    @Inject(MAILER) private readonly mailer: Mailer,
    @InjectQueue(ENROLLMENT_EMAILS_QUEUE) private readonly emails: Queue,
  ) {}

  async findAll(query: FindEnrollmentsDto) {
    const page = await this.repository.findAll(query);
    const titles = await this.courseCatalog.findTitles(page.items.map((enrollment) => enrollment.courseId));
    const items = page.items.map((enrollment) => ({ ...enrollment, courseTitle: titles.get(enrollment.courseId) }));
    return { ...page, items };
  }

  async findById(id: number) {
    const enrollment = await this.repository.findById(id);
    if (!enrollment) throw new NotFoundException('Matrícula não encontrada');
    return enrollment;
  }

  async create(dto: CreateEnrollmentDto) {
    await this.assertCourseIsOpen(dto.courseId);
    await this.assertNotEnrolled(dto.courseId, dto.studentEmail);
    const priceCents = await this.courseCatalog.findPriceCents(dto.courseId); // snapshot: today's price
    const enrollment = await this.repository.create({ ...dto, priceCents });
    await this.emails.add('welcome', { enrollmentId: enrollment.id }, { jobId: `welcome-${enrollment.id}` });
    return enrollment;
  }

  async cancel(id: number, actorId: number) {
    const enrollment = await this.findById(id);
    this.assertIsActive(enrollment);
    return this.repository.cancel(id, actorId);
  }

  async sendWelcome(enrollmentId: number) {
    const enrollment = await this.findById(enrollmentId);
    await this.mailer.send({ to: enrollment.studentEmail, template: 'enrollment-welcome', data: {} });
  }

  private async assertCourseIsOpen(courseId: number) {
    const isOpen = await this.courseCatalog.isOpenForEnrollment(courseId);
    if (!isOpen) throw new UnprocessableEntityException('Este curso não está aberto para matrícula');
  }

  private async assertNotEnrolled(courseId: number, studentEmail: string) {
    const isEnrolled = await this.repository.existsForStudent(courseId, studentEmail);
    if (isEnrolled) throw new ConflictException('Este aluno já está matriculado neste curso');
  }

  private assertIsActive(enrollment: { status: string }) {
    if (enrollment.status !== 'ACTIVE') throw new UnprocessableEntityException('Esta matrícula já foi cancelada');
  }
}
```

The course title arrives **in a batch** through the port: one query for the whole page, with no `include` crossing into another owner's table and no N+1.

The welcome e-mail leaves the request: the enrollment answers without waiting for the e-mail server, and a failure in sending is retried by the queue with growing delays, without undoing the enrollment. The payload carries only the id — personal data does not stay in Redis — and the deterministic `jobId` makes a second `add` for the same enrollment be ignored. `sendWelcome` rereads the enrollment to work with the current state. Queue delivery is *at least once*: the job may run twice. For a welcome e-mail, the rare duplicate is acceptable; when it is not (billing, payment, invoice), the job records that it already did the work and checks before doing it.

```ts
// enrollments/enrollments.repository.ts
const ENROLLMENT_SUMMARY = {
  id: true,
  courseId: true,
  studentEmail: true,
  priceCents: true,
  status: true,
  createdAt: true,
} as const satisfies Prisma.EnrollmentSelect;

@Injectable()
export class EnrollmentsRepository {
  constructor(
    private readonly db: DatabaseService,
    @Inject(FIELD_CIPHER) private readonly cipher: FieldCipher,
  ) {}

  async findAll({ courseId, page, pageSize }: FindEnrollmentsDto) {
    const where = { courseId };
    const [items, total] = await this.db.$transaction([
      this.db.enrollment.findMany({
        where,
        select: ENROLLMENT_SUMMARY,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.db.enrollment.count({ where }),
    ]);
    return { items, total };
  }

  async findById(id: number) {
    return this.db.enrollment.findUnique({ where: { id }, select: ENROLLMENT_SUMMARY });
  }

  async existsForStudent(courseId: number, studentEmail: string) {
    const enrollment = await this.db.enrollment.findUnique({
      where: { courseId_studentEmail: { courseId, studentEmail } },
      select: { id: true },
    });
    return enrollment !== null;
  }

  async create({ accessibilityNeeds, ...data }: CreateEnrollmentDto & { priceCents: number }) {
    return this.db.$transaction(async (tx) => {
      const enrollment = await tx.enrollment.create({
        data: { ...data, accessibilityNeeds: accessibilityNeeds ? this.cipher.encrypt(accessibilityNeeds) : null },
        select: ENROLLMENT_SUMMARY,
      });
      await tx.enrollmentAudit.create({ data: { enrollmentId: enrollment.id, action: 'create', actorId: null, after: enrollment } });
      return enrollment;
    });
  }

  async cancel(id: number, actorId: number) {
    return this.db.$transaction(async (tx) => {
      const before = await tx.enrollment.findUniqueOrThrow({ where: { id }, select: ENROLLMENT_SUMMARY });
      const after = await tx.enrollment.update({ where: { id }, data: { status: 'CANCELLED' }, select: ENROLLMENT_SUMMARY });
      await tx.enrollmentAudit.create({ data: { enrollmentId: id, action: 'cancel', actorId, before, after } });
      return after;
    });
  }
}
```

`cancel` has its name on purpose and hides the Prisma enum: the service does not need to import `EnrollmentStatus`. Creating and cancelling write the trail in the same transaction, in the module's audit table; `accessibilityNeeds` is encrypted on write and does not come out in the slice (`personal-data.md`).

### DTOs

```ts
// enrollments/dto/create-enrollment.dto.ts
export class CreateEnrollmentDto {
  @ApiProperty({ example: 12 })
  @IsInt({ message: 'O curso escolhido é inválido' })
  courseId: number;

  @ApiProperty({ example: 'aluna@exemplo.com' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail({}, { message: 'Informe um e-mail válido' })
  @MaxLength(254, { message: 'O e-mail pode ter no máximo 254 caracteres' })
  studentEmail: string;

  @ApiPropertyOptional({ example: 'Legendas nas aulas em vídeo' })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'A descrição pode ter no máximo 500 caracteres' })
  accessibilityNeeds?: string;
}
```

```ts
// courses/dto/update-course.dto.ts
export class UpdateCourseDto extends PartialType(CreateCourseDto, { skipNullProperties: false }) {
  @ApiProperty({ description: 'O updatedAt que a tela leu; a alteração só vale se ninguém mudou o curso desde então' })
  @Type(() => Date)
  @IsDate({ message: 'Recarregue o curso antes de alterar' })
  expectedUpdatedAt: Date;
}
```

`isPublished` is not in the DTO: publishing is the `publish` operation, with its own rule, and not a field the client edits.

### Tests

```ts
// courses/courses.service.spec.ts
describe('CoursesService.publish', () => {
  const repository = { findById: jest.fn(), update: jest.fn() };
  const lessonsService = { countByCourse: jest.fn() };
  const service = new CoursesService(repository as never, lessonsService as never);

  beforeEach(() => jest.resetAllMocks());

  it('refuses to publish a course without lessons', async () => {
    repository.findById.mockResolvedValue({ id: 1, isPublished: false });
    lessonsService.countByCourse.mockResolvedValue(0);

    const publishing = service.publish(1);

    await expect(publishing).rejects.toThrow(UnprocessableEntityException);
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('publishes a course with lessons', async () => {
    repository.findById.mockResolvedValue({ id: 1, isPublished: false });
    lessonsService.countByCourse.mockResolvedValue(3);

    await service.publish(1);

    expect(repository.update).toHaveBeenCalledWith(1, { isPublished: true });
  });
});
```

```ts
// courses/courses.controller.spec.ts — only the delegation; the rule is covered in the service
it('findOne passes the id along', async () => {
  const service = { findOne: jest.fn() };
  const controller = new CoursesController(service as never);

  await controller.findOne(7);

  expect(service.findOne).toHaveBeenCalledWith(7);
});
```

## 4. Checklist

- [ ] Is a piece's new example a snippet from this worked example, with no name, rule or table from a real project?
- [ ] Did a convention change (error, `null`, language, port)? Did the worked example change along with it, and the pieces that cite it too?
- [ ] Is the code of the open project being **measured** against the worked example, and not the other way around?

## 5. Cross-links

- Why each file of the set exists: `module-anatomy.md`.
- `courses` × `courses/lessons` × `enrollments`: `submodules.md`.
- The port of `enrollments` and the adapter of `courses`: `table-ownership.md`.
- Vocabulary, look-before, errors, DTO and tests: `operation-vocabulary-and-order.md`.
- The schema above, rule by rule: `prisma-modeling.md`.
- Trimming, batching, pagination and indexing of the queries above: `queries.md`.
- The cache of `CoursesRepository` and the queue of `enrollments`: `cache-and-queues.md`.
