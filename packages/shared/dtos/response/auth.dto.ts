import type { User } from "@repo/database";

export class UserResponseDto {
  id: string;
  email: string;
  createdAt: string;

  constructor(data: User) {
    this.id = data.id;
    this.email = data.email;
    this.createdAt = data.createdAt.toISOString();
  }
}

export class AuthResponseDto {
  accessToken: string;
  user: UserResponseDto;

  constructor(accessToken: string, user: User) {
    this.accessToken = accessToken;
    this.user = new UserResponseDto(user);
  }
}
