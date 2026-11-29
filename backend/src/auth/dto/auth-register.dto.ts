import {
  IsEmail,
  IsString,
  MinLength,
  MaxLength,
  IsOptional,
} from "class-validator";
export class AuthRegisterDto {
  @IsEmail() email!: string;
  @IsString() @MinLength(12) @MaxLength(72) password!: string;
  @IsOptional() @IsString() @MaxLength(120) name?: string;
}
