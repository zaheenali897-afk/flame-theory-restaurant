import { FieldRow, Form, Submit } from "@/components/site/Form";
import { requireUser } from "@/lib/auth";
import { changePassword, updateProfile } from "@/server/actions/account";
export default async function Page() {
  const user = await requireUser(), p = user.profile;
  return (
    <div className="grid gap-16 lg:grid-cols-2">
      <section><h2 className="mb-6 text-3xl">Your details</h2><Form action={updateProfile} refresh className="grid gap-5"><p>Signed in as {user.email}</p><FieldRow label="Name" name="name" autoComplete="name" defaultValue={p?.name} required /><FieldRow label="Phone" name="phone" type="tel" autoComplete="tel" defaultValue={p?.phone} /><FieldRow label="Address" name="address" autoComplete="street-address" defaultValue={p?.address} /><div className="grid gap-5 sm:grid-cols-2"><FieldRow label="Town or city" name="city" autoComplete="address-level2" defaultValue={p?.city} /><FieldRow label="Postcode" name="postcode" autoComplete="postal-code" defaultValue={p?.postcode} /></div><Submit>Save details</Submit></Form></section>
      <section><h2 className="mb-6 text-3xl">Password</h2><Form action={changePassword} reset className="grid gap-5"><FieldRow label="Current password" name="current" type="password" autoComplete="current-password" required /><FieldRow label="New password" name="password" type="password" autoComplete="new-password" minLength={10} help="At least 10 characters." required /><Submit className="btn btn-dark">Change password</Submit></Form></section>
    </div>
  );
}
