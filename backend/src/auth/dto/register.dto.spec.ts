import { validate } from 'class-validator';
import { RegisterDto } from './register.dto';

describe('RegisterDto', () => {
  const validData = {
    email: 'jakub@example.com',
    password: 'StrongPass1!',
    name: 'Jakub',
    surname: 'Nowak',
    phone: '+48123456789',
  };

  it('accepts a valid email address and Polish phone number', async () => {
    const dto = Object.assign(new RegisterDto(), validData);

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('rejects invalid email addresses and phone numbers', async () => {
    const dto = Object.assign(new RegisterDto(), {
      ...validData,
      email: 'not-an-email',
      phone: '12345',
    });

    const errors = await validate(dto);

    expect(errors.map(({ property }) => property)).toEqual(
      expect.arrayContaining(['email', 'phone']),
    );
  });
});
