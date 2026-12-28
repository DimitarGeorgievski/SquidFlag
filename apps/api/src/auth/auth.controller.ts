import {
  Controller,
  Post,
  Get,
  Body,
  Res,
  Req,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  ApiTags,
  ApiOperation,
  ApiCookieAuth,
  ApiOkResponse,
  ApiCreatedResponse,
  ApiUnauthorizedResponse,
  ApiResponse,
  ApiBody,
} from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { Public } from './guards/public.decorator';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';
import { registerDtoSchema, RegisterDto } from './dto/register.dto';
import { loginDtoSchema, LoginDto } from './dto/login.dto';
import type { FastifyReply, FastifyRequest } from 'fastify';

const authResponseExample = {
  user: {
    id: '018f1a2b-3c4d-7e8f-9a0b-1c2d3e4f5g6h',
    email: 'user@example.com',
  },
};

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @Public()
  @Throttle({ long: { limit: 3, ttl: 3_600_000 } })
  @ApiOperation({
    summary: 'Bootstrap registration (first user only)',
    description:
      'Allows registration only while the initial bootstrap is available. Limited to 3 requests per hour.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['email', 'password'],
      properties: {
        email: {
          type: 'string',
          format: 'email',
          example: 'user@example.com',
        },
        password: {
          type: 'string',
          minLength: 8,
          example: 'SecurePassword123!',
        },
      },
    },
  })
  @ApiCreatedResponse({
    description: 'User successfully registered',
    example: authResponseExample,
  })
  @ApiResponse({ status: 409, description: 'Bootstrap already complete' })
  @HttpCode(HttpStatus.CREATED)
  async register(
    @Body() body: RegisterDto,
    @Res({ passthrough: true }) res: FastifyReply,
  ) {
    const parsed = registerDtoSchema.parse(body);
    return this.authService.register(parsed, res);
  }

  @Post('login')
  @Public()
  @Throttle({ short: { limit: 5, ttl: 60_000 } })
  @ApiOperation({
    summary: 'User login',
    description:
      'Authenticates a user and issues authentication cookies. Limited to 5 requests per minute.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['email', 'password'],
      properties: {
        email: {
          type: 'string',
          format: 'email',
          example: 'user@example.com',
        },
        password: {
          type: 'string',
          minLength: 1,
          example: 'SecurePassword123!',
        },
      },
    },
  })
  @ApiOkResponse({
    description: 'Successfully authenticated',
    example: authResponseExample,
  })
  @ApiUnauthorizedResponse({ description: 'Invalid credentials' })
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() body: LoginDto,
    @Res({ passthrough: true }) res: FastifyReply,
  ) {
    const parsed = loginDtoSchema.parse(body);
    return this.authService.login(parsed, res);
  }

  @Post('refresh')
  @Public()
  @Throttle({ short: { limit: 10, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Refresh access and refresh tokens',
    description:
      'Uses the refresh_token cookie to rotate authentication tokens. Limited to 10 requests per minute.',
  })
  @ApiCookieAuth('refresh_token')
  @ApiOkResponse({
    description: 'Tokens successfully refreshed',
    example: authResponseExample,
  })
  @ApiUnauthorizedResponse({ description: 'Invalid or expired refresh token' })
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Res({ passthrough: true }) res: FastifyReply,
    @Req() req: FastifyRequest,
  ) {
    return this.authService.refresh(req.cookies?.['refresh_token'], res);
  }

  @Post('logout')
  @Public()
  @ApiOperation({
    summary: 'User logout',
    description:
      'Invalidates the refresh token and clears authentication cookies.',
  })
  @ApiCookieAuth('refresh_token')
  @ApiOkResponse({
    description: 'Successfully logged out',
    example: { ok: true },
  })
  @HttpCode(HttpStatus.OK)
  async logout(
    @Res({ passthrough: true }) res: FastifyReply,
    @Req() req: FastifyRequest,
  ) {
    return this.authService.logout(req.cookies?.['refresh_token'], res);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: 'Get current user and organization memberships' })
  @ApiOkResponse({ description: 'Current user and organization memberships' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @HttpCode(HttpStatus.OK)
  me(@CurrentUser() user: { sub: string; email: string }) {
    return this.authService.getCurrentUser(user.sub);
  }
}
