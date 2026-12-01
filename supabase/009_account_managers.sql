-- ============================================================
--  Pexeta Ops — account manager per client (Dec 2026)
--  Run once in Supabase: SQL Editor → New query → paste → Run. Safe to run again.
--  The account manager is copied on the weekly seller report email.
-- ============================================================

alter table clients add column if not exists account_manager_id uuid references team_members(id) on delete set null;

-- Assignments as of 1 Dec 2026
update clients set account_manager_id = (select id from team_members where email = 'kanna@pexeta.in')
 where name in ('Pickadel', 'Nutreeware', 'Noscomp', 'Morphues', 'Indiechef - Femina', 'Zooplay', 'Craft''s Lane');

update clients set account_manager_id = (select id from team_members where email = 'yuhanthra@pexeta.in')
 where name in ('Mahaa Kitchenware', 'Zishta Tradition', 'Sowbaghya', 'Sorrel Inspired Living', 'Root and Soil', 'Ganesh Pure Camphor (SKJ)');

-- Check: every brand with its account manager
select c.name, m.full_name as account_manager
  from clients c left join team_members m on m.id = c.account_manager_id
 where c.active order by c.name;
