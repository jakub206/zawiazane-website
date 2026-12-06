import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  OrderCustomerDto,
  OrderDeliveryMethod,
} from './create-order.dto';

describe('OrderCustomerDto', () => {
  it('does not require a home address for parcel locker delivery', async () => {
    const customer = plainToInstance(OrderCustomerDto, {
      name: 'Jakub',
      surname: 'Luzak',
      email: 'jakub@example.com',
      phone: '567190232',
      deliveryMethod: OrderDeliveryMethod.PARCEL_LOCKER,
      city: 'Rostarzewo',
      parcelLockerCode: 'ROS1234',
    });

    await expect(validate(customer)).resolves.toHaveLength(0);
  });

  it('still requires a complete address for home delivery', async () => {
    const customer = plainToInstance(OrderCustomerDto, {
      name: 'Jakub',
      surname: 'Luzak',
      email: 'jakub@example.com',
      phone: '567190232',
      deliveryMethod: OrderDeliveryMethod.HOME_DELIVERY,
      city: 'Rostarzewo',
    });

    const errors = await validate(customer);

    expect(errors.map((error) => error.property)).toEqual(
      expect.arrayContaining(['street', 'postalCode']),
    );
  });
});
