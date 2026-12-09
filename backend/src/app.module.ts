import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { CareModule } from './care/care.module';
import { AdminModule } from './admin/admin.module';
import { User } from './entities/user.entity';
import { HydrationLog } from './entities/hydration-log.entity';
import { BottleState } from './entities/bottle-state.entity';
import { RoutineItem } from './entities/routine-item.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '.env.local'],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get<string>('DB_HOST', 'localhost'),
        port: parseInt(config.get<string>('DB_PORT', '3306'), 10),
        username: config.get<string>('DB_USERNAME', 'root'),
        password: config.get<string>('DB_PASSWORD', ''),
        database: config.get<string>('DB_NAME', 'care_app'),
        entities: [User, HydrationLog, BottleState, RoutineItem],
        synchronize: config.get<string>('DB_SYNCHRONIZE', 'false') === 'true',
        charset: 'utf8mb4',
        extra: {
          // Hostingial shared hosting friendly connection pool limit
          connectionLimit: parseInt(
            config.get<string>('DB_CONNECTION_LIMIT', '5'),
            10,
          ),
          waitForConnections: true,
          queueLimit: 0,
        },
      }),
    }),
    AuthModule,
    CareModule,
    AdminModule,
  ],
})
export class AppModule { }

