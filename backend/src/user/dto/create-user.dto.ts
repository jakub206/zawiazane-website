import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsEmail,
  MinLength,
  Matches,
  MaxLength,
} from 'class-validator';

export class CreateUserDto {
  @ApiProperty({ example: 'SilneHaslo123!' })
  @IsString()
  @MinLength(8, { message: 'Password must have at least 8 characters.' })
  @Matches(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
    {
      message:
        'Password must contain at least one uppercase letter, one digit, and one special character (@$!%*?&).',
    },
  )
  password!: string;

  @ApiProperty({ example: 'jakub@example.com' })
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ example: '+48123456789' })
  @IsString()
  @Matches(/^(?:\+48)?(?:\d{9})$/, {
    message: 'Podaj 9 cyfr, opcjonalnie z prefiksem +48.',
  })
  phone!: string;

  @ApiProperty({ example: 'Jakub' })
  @IsString()
  name!: string;

  @ApiProperty({ example: 'Luzak' })
  @IsString()
  surname!: string;
}
