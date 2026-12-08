import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import { Head, useForm } from '@inertiajs/react';

export default function CompleteProfile({ accessCode }) {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        password: '',
        password_confirmation: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('collaborator.setup.store'));
    };

    return (
        <div className="min-h-screen bg-[#f4f6f9] dark:bg-zinc-900 flex items-center justify-center px-4 py-10">
            <Head title="Completar perfil" />
            <div className="w-full max-w-lg">
                <div className="mb-6 text-center">
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 shadow-lg">
                        <svg className="h-7 w-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                    </div>
                    <p className="text-sm font-semibold text-cyan-700 dark:text-cyan-400 mb-1">Primeiro acesso</p>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-zinc-100">Complete seu perfil</h1>
                    <p className="mt-2 text-sm text-gray-600 dark:text-zinc-400">
                        Para continuar, informe seu nome completo e defina uma nova senha.
                    </p>
                </div>

                <div className="rounded-xl bg-white dark:bg-zinc-800 shadow-xl dark:shadow-zinc-900/50 border border-gray-200 dark:border-zinc-700 overflow-hidden">
                    <div className="h-1.5 bg-gradient-to-r from-cyan-500 to-blue-600" />
                    <div className="p-6 sm:p-8">
                        {accessCode && (
                            <div className="mb-6 rounded-lg bg-gradient-to-br from-gray-50 to-gray-100 dark:from-zinc-700 dark:to-zinc-700/50 border border-gray-200 dark:border-zinc-600 px-4 py-3">
                                <p className="text-sm text-gray-600 dark:text-zinc-400">Código de acesso</p>
                                <p className="font-mono text-lg font-semibold text-gray-900 dark:text-zinc-100">{accessCode}</p>
                            </div>
                        )}

                        <form onSubmit={submit} className="space-y-5">
                            <div>
                                <InputLabel htmlFor="name" value="Nome completo" className="text-gray-700 dark:text-zinc-200" />
                                <TextInput
                                    id="name"
                                    value={data.name}
                                    className="mt-2 block w-full border-gray-300 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 focus:border-cyan-500 focus:ring-cyan-500"
                                    autoComplete="name"
                                    autoFocus
                                    onChange={(e) => setData('name', e.target.value)}
                                    placeholder="Digite seu nome completo"
                                    required
                                />
                                <InputError message={errors.name} className="mt-2" />
                            </div>

                            <div>
                                <InputLabel htmlFor="password" value="Nova senha" className="text-gray-700 dark:text-zinc-200" />
                                <TextInput
                                    id="password"
                                    type="password"
                                    value={data.password}
                                    className="mt-2 block w-full border-gray-300 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 focus:border-cyan-500 focus:ring-cyan-500"
                                    autoComplete="new-password"
                                    onChange={(e) => setData('password', e.target.value)}
                                    placeholder="Crie uma nova senha"
                                    required
                                />
                                <InputError message={errors.password} className="mt-2" />
                                <p className="mt-2 text-xs text-gray-500 dark:text-zinc-400">Mínimo 8 caracteres. Não use a senha padrão (12345678).</p>
                            </div>

                            <div>
                                <InputLabel htmlFor="password_confirmation" value="Confirmar nova senha" className="text-gray-700 dark:text-zinc-200" />
                                <TextInput
                                    id="password_confirmation"
                                    type="password"
                                    value={data.password_confirmation}
                                    className="mt-2 block w-full border-gray-300 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 focus:border-cyan-500 focus:ring-cyan-500"
                                    autoComplete="new-password"
                                    onChange={(e) => setData('password_confirmation', e.target.value)}
                                    placeholder="Repita a nova senha"
                                    required
                                />
                                <InputError message={errors.password_confirmation} className="mt-2" />
                            </div>

                            <div className="pt-2">
                                <PrimaryButton disabled={processing} className="w-full justify-center bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 focus:ring-cyan-500">
                                    {processing ? 'Salvando...' : 'Salvar e continuar'}
                                </PrimaryButton>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}
