# 06 — Users and orders feature screens

1. Users - added a searchable, filterable, paginated table of accounts plus a detail page, with admins able to activate/deactivate people and change their role; 
2. Orders - added the same pattern for orders, with admins able to refund or cancel.
3. Each team got its own data store (its own mock backend, its own local state for filters), and since both now need their own mocked endpoints running inside the same shell page at once, each one exposes its mock handlers the same way it exposes its screen, so the shell can combine them into a single backend instead of two mock servers.
