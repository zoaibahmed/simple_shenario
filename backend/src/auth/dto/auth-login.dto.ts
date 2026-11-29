import { IsEmail, IsString, MaxLength } from "class-validator";
export class AuthLoginDto {
  @IsEmail() email!: string;
  @IsString() @MaxLength(72) password!: string;
}
