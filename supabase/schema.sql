create extension if not exists pgcrypto;

create table specialties (
  key text primary key,
  name text not null,
  counter int not null default 0,
  is_active boolean not null default true
);

create table accounts (
  username text primary key,
  password_hash text not null,
  role text not null check (role in ('reg','entry','admin')),
  specialty_key text references specialties(key),
  is_active boolean not null default true
);

create table patients (
  id bigint generated always as identity primary key,
  specialty_key text not null references specialties(key),
  ticket_number int not null,
  name text not null,
  phone text,
  seen boolean not null default false,
  seen_at timestamptz,
  created_at timestamptz not null default now(),
  unique (specialty_key, ticket_number)
);

alter table specialties enable row level security;
alter table accounts enable row level security;
alter table patients enable row level security;

insert into specialties (key, name) values
  ('asnan', 'طب الأسنان'),
  ('ouyoun', 'العيون'),
  ('atfal', 'الأطفال'),
  ('amm', 'الطب العام'),
  ('jild', 'الجلد'),
  ('qalb', 'القلب'),
  ('anf', 'الأنف والحنجرة'),
  ('khitan', 'الختان'),
  ('maeda', 'المعدة'),
  ('sukari', 'السكري'),
  ('roumatizm', 'الروماتيزم'),
  ('masalik', 'المسالك البولية');

insert into accounts (username, password_hash, role, specialty_key) values
  ('admin', crypt('admin1234', gen_salt('bf')), 'admin', null),
  ('taamin', crypt('1234', gen_salt('bf')), 'entry', null);

insert into accounts (username, password_hash, role, specialty_key)
select 'tasjil_' || key, crypt('1234', gen_salt('bf')), 'reg', key
from specialties;

create or replace function login(p_username text, p_password text)
returns table (role text, specialty_key text, specialty_name text)
language plpgsql security definer as $$
declare
  v_acc accounts;
begin
  select * into v_acc from accounts where username = p_username and is_active = true;
  if not found or v_acc.password_hash <> crypt(p_password, v_acc.password_hash) then
    raise exception 'invalid_credentials';
  end if;
  return query
    select v_acc.role, v_acc.specialty_key,
      (select name from specialties where key = v_acc.specialty_key);
end;
$$;

create or replace function register_patient(p_username text, p_password text, p_name text, p_phone text)
returns int language plpgsql security definer as $$
declare
  v_acc accounts;
  v_ticket int;
begin
  select * into v_acc from accounts
    where username = p_username and is_active = true and role = 'reg';
  if not found or v_acc.password_hash <> crypt(p_password, v_acc.password_hash) then
    raise exception 'invalid_credentials';
  end if;

  update specialties set counter = counter + 1
    where key = v_acc.specialty_key
    returning counter into v_ticket;

  insert into patients (specialty_key, ticket_number, name, phone)
    values (v_acc.specialty_key, v_ticket, p_name, nullif(p_phone, ''));

  return v_ticket;
end;
$$;

create or replace function search_patients(p_username text, p_password text, p_query text)
returns setof patients language plpgsql security definer as $$
declare
  v_acc accounts;
begin
  select * into v_acc from accounts
    where username = p_username and is_active = true and role = 'reg';
  if not found or v_acc.password_hash <> crypt(p_password, v_acc.password_hash) then
    raise exception 'invalid_credentials';
  end if;

  return query select * from patients
    where specialty_key = v_acc.specialty_key
    and (name ilike '%' || p_query || '%' or phone ilike '%' || p_query || '%')
    order by ticket_number desc
    limit 30;
end;
$$;

create or replace function confirm_entry(p_username text, p_password text, p_specialty_key text, p_ticket int)
returns table (status text, patient_name text, ticket_number int)
language plpgsql security definer as $$
declare
  v_acc accounts;
  v_patient patients;
begin
  select * into v_acc from accounts
    where username = p_username and is_active = true and role = 'entry';
  if not found or v_acc.password_hash <> crypt(p_password, v_acc.password_hash) then
    raise exception 'invalid_credentials';
  end if;

  select * into v_patient from patients
    where specialty_key = p_specialty_key and ticket_number = p_ticket;

  if not found then
    return query select 'notfound', null::text, null::int;
    return;
  end if;

  if v_patient.seen then
    return query select 'already', v_patient.name, v_patient.ticket_number;
    return;
  end if;

  update patients set seen = true, seen_at = now() where id = v_patient.id;
  return query select 'ok', v_patient.name, v_patient.ticket_number;
end;
$$;

create or replace function entry_stats(p_username text, p_password text, p_specialty_key text)
returns table (registered int, seen int)
language plpgsql security definer as $$
declare
  v_acc accounts;
begin
  select * into v_acc from accounts
    where username = p_username and is_active = true and role = 'entry';
  if not found or v_acc.password_hash <> crypt(p_password, v_acc.password_hash) then
    raise exception 'invalid_credentials';
  end if;

  return query select count(*)::int, count(*) filter (where seen)::int
    from patients where specialty_key = p_specialty_key;
end;
$$;

create or replace function admin_dashboard(p_username text, p_password text)
returns table (specialty_key text, specialty_name text, registered int, seen int)
language plpgsql security definer as $$
declare
  v_acc accounts;
begin
  select * into v_acc from accounts
    where username = p_username and is_active = true and role = 'admin';
  if not found or v_acc.password_hash <> crypt(p_password, v_acc.password_hash) then
    raise exception 'invalid_credentials';
  end if;

  return query
    select s.key, s.name,
      coalesce(count(p.id), 0)::int,
      coalesce(count(p.id) filter (where p.seen), 0)::int
    from specialties s
    left join patients p on p.specialty_key = s.key
    group by s.key, s.name
    order by s.name;
end;
$$;

create or replace function admin_patients(p_username text, p_password text, p_specialty_key text)
returns setof patients language plpgsql security definer as $$
declare
  v_acc accounts;
begin
  select * into v_acc from accounts
    where username = p_username and is_active = true and role = 'admin';
  if not found or v_acc.password_hash <> crypt(p_password, v_acc.password_hash) then
    raise exception 'invalid_credentials';
  end if;

  return query select * from patients
    where specialty_key = p_specialty_key
    order by ticket_number desc;
end;
$$;

create or replace function admin_set_password(p_username text, p_password text, p_target_username text, p_new_password text)
returns void language plpgsql security definer as $$
declare
  v_acc accounts;
begin
  select * into v_acc from accounts
    where username = p_username and is_active = true and role = 'admin';
  if not found or v_acc.password_hash <> crypt(p_password, v_acc.password_hash) then
    raise exception 'invalid_credentials';
  end if;

  update accounts set password_hash = crypt(p_new_password, gen_salt('bf'))
    where username = p_target_username;
end;
$$;

create or replace function admin_set_active(p_username text, p_password text, p_target_username text, p_active boolean)
returns void language plpgsql security definer as $$
declare
  v_acc accounts;
begin
  select * into v_acc from accounts
    where username = p_username and is_active = true and role = 'admin';
  if not found or v_acc.password_hash <> crypt(p_password, v_acc.password_hash) then
    raise exception 'invalid_credentials';
  end if;

  update accounts set is_active = p_active where username = p_target_username;
end;
$$;

create or replace function admin_list_accounts(p_username text, p_password text)
returns table (username text, role text, specialty_key text, is_active boolean)
language plpgsql security definer as $$
declare
  v_acc accounts;
begin
  select * into v_acc from accounts
    where username = p_username and is_active = true and role = 'admin';
  if not found or v_acc.password_hash <> crypt(p_password, v_acc.password_hash) then
    raise exception 'invalid_credentials';
  end if;

  return query select a.username, a.role, a.specialty_key, a.is_active
    from accounts a order by a.role, a.username;
end;
$$;

grant execute on all functions in schema public to anon;
