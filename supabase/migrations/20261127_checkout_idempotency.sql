alter table public.orders
  add column if not exists checkout_idempotency_key uuid,
  add column if not exists checkout_request_hash text;

create unique index if not exists orders_user_checkout_idempotency_key_idx
  on public.orders(user_id, checkout_idempotency_key)
  where checkout_idempotency_key is not null;
