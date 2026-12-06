import {
  IsByteLength,
  IsEmail,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @IsByteLength(8, 72)
  password!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @Matches(/\S/)
  name!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @Matches(/\S/)
  surname!: string;

  @IsString()
  @Matches(/^(?:\+48)?\d{9}$/, {
    message: 'Podaj 9 cyfr, opcjonalnie z prefiksem +48.',
  })
  phone!: string;
}
