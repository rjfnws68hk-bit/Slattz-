alter table profiles add column if not exists gender text not null default '';
alter table profiles add column if not exists photo_verified boolean not null default false;
alter table profiles add column if not exists verification_photo text not null default '';

update profiles set photo_verified = true where is_sample = true and photo_verified = false;

update profiles set gender = 'Female' where id in (
  'sample-maya','sample-priya','sample-amara','sample-sofia','sample-hana','sample-lena',
  'sample-aisha','sample-chloe','sample-samira','sample-teen-mina','sample-teen-nia',
  'sample-teen-lulu','sample-teen-zoe','sample-teen-bea'
);
update profiles set gender = 'Male' where id in (
  'sample-jordan','sample-leo','sample-noah','sample-eli','sample-marcus','sample-owen',
  'sample-diego','sample-teen-jay','sample-teen-rio','sample-teen-omar','sample-teen-kai',
  'sample-teen-ash','sample-teen-remy','sample-teen-nico'
);
