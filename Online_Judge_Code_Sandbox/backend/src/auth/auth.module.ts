import { Global, Module } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AuthController, TenantsController } from './auth.controller';
import { JwtAuthGuard, OptionalJwtAuthGuard, RolesGuard } from './auth.guards';
import { AuthService } from './auth.service';

@Global()
@Module({
  controllers: [AuthController, TenantsController],
  providers: [AuthService, PrismaService, JwtAuthGuard, OptionalJwtAuthGuard, RolesGuard],
  exports: [AuthService, JwtAuthGuard, OptionalJwtAuthGuard, RolesGuard],
})
export class AuthModule {}
