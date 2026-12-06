import {
  IsByteLength,
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @IsEmail()
  @MaxLength(254)
  email?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @Matches(/\S/)
  name?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @Matches(/\S/)
  surname?: string;

  @IsOptional()
  @IsString()
  @Matches(/^(?:\+48)?\d{9}$/, {
    message: 'Podaj 9 cyfr, opcjonalnie z prefiksem +48.',
  })
  phone?: string;

  @IsOptional()
  @IsString()
  @IsByteLength(1, 72)
  currentPassword?: string;

  @IsOptional()
  @IsString()
  @IsByteLength(8, 72)
  newPassword?: string;
}
