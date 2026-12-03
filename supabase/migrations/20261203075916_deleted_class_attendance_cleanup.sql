-- Close live attendance atomically when a class is softly deleted. Historical check-ins stay untouched.
create or replace function private.delete_managed_class(cid uuid,expected_revision integer)returns void language plpgsql security definer set search_path=''as $$declare old public.classes%rowtype;begin
 select * into old from public.classes where id=cid for update;
 if auth.uid()is null or not found or not private.manages_branch(old.branch_id)then raise exception 'Not authorized'using errcode='42501';end if;
 if old.deleted_at is not null then return;end if;
 if old.metadata_revision<>expected_revision then raise exception 'Lớp vừa được cập nhật. Hãy tải lại thông tin.'using errcode='40001';end if;
 update public.classes set deleted_at=now(),archived_at=coalesce(archived_at,now()),metadata_revision=metadata_revision+1 where id=cid;
 update public.attendance_windows set cancelled=true,closed_at=now()where class_id=cid and not cancelled and closes_at>now();
 insert into public.audit_logs(actor_id,event,class_id,entity_id,before_value,after_value)values(auth.uid(),'class_deleted',cid,cid,to_jsonb(old),jsonb_build_object('deleted_at',now()));
end$$;
