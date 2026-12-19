alter table public.orders
  add column if not exists flutterwave_payment_link text,
  add column if not exists flutterwave_transaction_id text;

create unique index if not exists orders_flutterwave_transaction_id_idx
  on public.orders(flutterwave_transaction_id)
  where flutterwave_transaction_id is not null;
