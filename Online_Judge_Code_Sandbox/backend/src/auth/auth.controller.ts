import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentUser, TenantHeader } from './auth.decorators';
import { LoginDto, LogoutDto, RefreshTokenDto, RegisterDto, SwitchTenantDto } from './auth.dto';
import { JwtAuthGuard, OptionalJwtAuthGuard } from './auth.guards';
import { AuthService } from './auth.service';
import type { AuthUser } from './auth.types';

@Controller('tenants')
export class TenantsController {
  constructor(private readonly authService: AuthService) {}

  @Get('resolve')
  resolve(@Query('slug') slug: string) {
    return this.authService.resolveTenant(slug || '');
  }

  @Get()
  list() {
    return this.authService.listActiveTenants();
  }
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  register(@Body() dto: RegisterDto, @TenantHeader() tenantSlug?: string) {
    return this.authService.register(dto, tenantSlug);
  }

  @Post('login')
  login(@Body() dto: LoginDto, @TenantHeader() tenantSlug?: string) {
    return this.authService.login(dto, tenantSlug);
  }

  @Post('refresh')
  refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto.refreshToken);
  }

  @Post('switch-tenant')
  @UseGuards(JwtAuthGuard)
  switchTenant(@CurrentUser() user: AuthUser, @Body() dto: SwitchTenantDto) {
    return this.authService.switchTenant(user, dto);
  }

  @Post('logout')
  @UseGuards(OptionalJwtAuthGuard)
  logout(@CurrentUser() user: AuthUser | undefined, @Body() dto: LogoutDto) {
    return this.authService.logout(user, dto?.refreshToken);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: AuthUser) {
    return this.authService.me(user);
  }
}
