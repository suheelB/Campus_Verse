import { FormEvent, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronDown, ChevronUp, Loader2, Plus, Receipt, Wallet } from 'lucide-react'
import { useAuth } from '@/features/auth/AuthContext'
import { budgetsApi } from '@/services/operationsApi'
import { apiErrorMessage } from '@/services/api'
import { EmptyState, OperationsPage, StatusBadge, formatDate, formatMoney } from './shared'
import { useOperationsClub } from './useOperationsClub'

export function BudgetsPage() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const { clubId, setClubId, manageable } = useOperationsClub()
  const [showForm, setShowForm] = useState(false)
  const [notice, setNotice] = useState('')
  const [openBudget, setOpenBudget] = useState<string | null>(null)

  const budgets = useQuery({ queryKey: ['budgets', clubId], queryFn: () => budgetsApi.list(clubId), enabled: !!clubId })
  const expenses = useQuery({ queryKey: ['budget-expenses', openBudget], queryFn: () => budgetsApi.expenses(openBudget!), enabled: !!openBudget })

  const invalidate = async () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['budgets'] }),
    queryClient.invalidateQueries({ queryKey: ['budget-expenses'] }),
  ])
  const create = useMutation({ mutationFn: budgetsApi.create, onSuccess: async () => {
    setShowForm(false); setNotice('Budget request submitted for administrator approval.'); await invalidate()
  }, onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not submit budget request.')) })
  const decide = useMutation({ mutationFn: ({ id, approve }: { id: string; approve: boolean }) =>
    budgetsApi.decide(id, approve), onSuccess: async () => { setNotice('Budget decision saved.'); await invalidate() },
  onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not save this decision.')) })
  const addExpense = useMutation({ mutationFn: ({ id, form }: { id: string; form: FormData }) =>
    budgetsApi.addExpense(id, { title: String(form.get('title') || '').trim(), amount: Number(form.get('amount') || 0), incurredOn: String(form.get('incurredOn') || '') || undefined, receiptUrl: String(form.get('receiptUrl') || '').trim() || undefined }),
  onSuccess: async () => { setNotice('Expense recorded against the approved budget.'); await invalidate() },
  onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not record this expense.')) })

  function submitBudget(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget)
    create.mutate({ clubId, title: String(form.get('title') || '').trim(), purpose: String(form.get('purpose') || '').trim() || undefined, amount: Number(form.get('amount') || 0) })
  }

  return (
    <OperationsPage eyebrow="P2 · Club operations" title="Budget requests" description="Plan club spending, request approval from college administrators, and keep every expense tied to an approved budget." actions={clubId ? <button className="btn-primary gap-2" onClick={() => setShowForm((open) => !open)}><Plus className="h-4 w-4" /> Request budget</button> : undefined}>
      {notice && <p role="status" className="rounded-lg border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-900">{notice}</p>}

      {manageable.length > 0 && <section className="card p-5"><label className="label" htmlFor="budget-club">Club</label><select id="budget-club" className="input mt-1.5 max-w-md" value={clubId} onChange={(event) => setClubId(event.target.value)}>{manageable.map((club) => <option key={club.id} value={club.id}>{club.name}</option>)}</select></section>}

      {showForm && clubId && <section className="card p-6"><h2 className="text-xl font-semibold">Request a budget</h2><form onSubmit={submitBudget} className="mt-5 grid gap-4 md:grid-cols-2"><label className="space-y-1.5"><span className="label">Title</span><input className="input" name="title" required maxLength={200} placeholder="Hackathon supplies" /></label><label className="space-y-1.5"><span className="label">Amount (USD)</span><input className="input" name="amount" type="number" min="0.01" step="0.01" required /></label><label className="space-y-1.5 md:col-span-2"><span className="label">Purpose <span className="font-normal text-gray-500">(optional)</span></span><textarea className="input h-24" name="purpose" maxLength={5000} placeholder="What will this budget cover?" /></label><div className="flex gap-3 md:col-span-2"><button className="btn-primary" disabled={create.isPending}>{create.isPending ? 'Submitting…' : 'Submit request'}</button><button className="btn-outline" type="button" onClick={() => setShowForm(false)}>Cancel</button></div></form></section>}

      {!clubId ? <EmptyState icon={Wallet} title="Choose a club" description="Manage a club to request and track budgets." /> : budgets.isLoading ? <Loading /> : (budgets.data ?? []).length === 0 ? <EmptyState icon={Wallet} title="No budget requests" description="Submit a budget request for your club’s next activity." action={<button className="btn-primary" onClick={() => setShowForm(true)}>Request budget</button>} /> : (
        <div className="space-y-4">
          {(budgets.data ?? []).map((budget) => {
            const percent = budget.amount > 0 ? Math.min(100, Math.round((budget.spentAmount / budget.amount) * 100)) : 0
            const open = openBudget === budget.id
            return (
              <article key={budget.id} className="card p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div><div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-semibold">{budget.title}</h2><StatusBadge status={budget.status} /></div><p className="mt-1 text-sm text-gray-500">Requested by {budget.requestedByName} · {formatDate(budget.createdAt)}</p></div>
                  <div className="text-right"><p className="text-2xl font-bold">{formatMoney(budget.amount)}</p><p className="text-xs text-gray-500">{formatMoney(budget.remainingAmount)} remaining</p></div>
                </div>
                {budget.purpose && <p className="mt-3 text-sm text-gray-600">{budget.purpose}</p>}
                <div className="mt-4"><div className="h-2 overflow-hidden rounded-full bg-gray-100"><div className={`h-full rounded-full ${percent >= 90 ? 'bg-amber-500' : 'bg-primary-600'}`} style={{ width: `${percent}%` }} /></div><p className="mt-1.5 text-xs text-gray-500">{formatMoney(budget.spentAmount)} spent · {percent}% of approved budget</p></div>
                {budget.decisionNote && <p className="mt-3 rounded-lg bg-gray-50 p-3 text-sm text-gray-600">Decision: {budget.decisionNote}</p>}
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-4">
                  {user?.collegeAdmin && budget.status === 'PENDING' && <><button className="btn-primary !px-3 !py-1.5 text-xs" disabled={decide.isPending} onClick={() => decide.mutate({ id: budget.id, approve: true })}>Approve</button><button className="btn-outline !px-3 !py-1.5 text-xs" disabled={decide.isPending} onClick={() => decide.mutate({ id: budget.id, approve: false })}>Reject</button></>}
                  {budget.status === 'APPROVED' && <button className="btn-outline gap-1 !px-3 !py-1.5 text-xs" onClick={() => setOpenBudget(open ? null : budget.id)}>{open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />} {open ? 'Hide expenses' : 'Expenses'}</button>}
                </div>
                {open && <div className="mt-4 border-t border-gray-100 pt-4"><div className="flex items-center gap-2"><Receipt className="h-4 w-4 text-primary-700" /><h3 className="font-semibold">Expense records</h3></div>{expenses.isLoading ? <Loading /> : <div className="mt-3 space-y-2">{(expenses.data ?? []).map((expense) => <div key={expense.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-gray-50 px-3 py-2 text-sm"><div><p className="font-medium">{expense.title}</p><p className="text-xs text-gray-500">{formatDate(expense.incurredOn)} · {expense.recordedByName}</p></div><p className="font-semibold">{formatMoney(expense.amount)}</p></div>)}{(expenses.data ?? []).length === 0 && <p className="text-sm text-gray-500">No expenses recorded yet.</p>}</div>}<form className="mt-4 grid gap-3 md:grid-cols-4" onSubmit={(event) => { event.preventDefault(); addExpense.mutate({ id: budget.id, form: new FormData(event.currentTarget) }); event.currentTarget.reset() }}><input className="input md:col-span-2" name="title" placeholder="Expense title" required maxLength={200} /><input className="input" name="amount" type="number" min="0.01" step="0.01" placeholder="Amount" required /><input className="input" name="incurredOn" type="date" /><input className="input md:col-span-3" name="receiptUrl" type="url" placeholder="Receipt link (optional)" /><button className="btn-primary !py-2" disabled={addExpense.isPending}>Add expense</button></form></div>}
              </article>
            )
          })}
        </div>
      )}
    </OperationsPage>
  )
}

function Loading() { return <div className="flex min-h-32 items-center justify-center text-gray-500"><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading…</div> }
