## Nesting rules

The nesting relations themselves (`swap`, `nest-fixed`, `nest-exposed`, `follow`, `variantWhen`) are in
[`api-and-anatomy.md`](api-and-anatomy.md) §3.

### expose-dont-multiply

- **Must:** nest the child `nest-exposed` and name the axes a consumer drives in `expose`, so they surface on the parent as nested-instance properties.
- **Mistake:** restating the child's axes in the parent's own variant matrix. The checkbox row once had 54 members that mirrored its control's; exposing them left 3.
- **Settled by:** #1330

### host-label-exposed

- **Must:** nest FieldLabel `nest-exposed`, exposing `emphasis` and `weight`, in every host that carries one, so a designer adjusts it from the host's panel. Only the default differs: a field's label is regular, a group's heading bold.
- **Mistake:** a group that fixes its heading's weight with `nest-fixed`.
- **Settled by:** Q348 on #2706
