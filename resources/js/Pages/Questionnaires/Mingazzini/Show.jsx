import ManeuverShow from '../MotorManeuvers/Show';
import { Instructions, Results } from './Content';

export default function Show(props) {
    return (
        <ManeuverShow
            {...props}
            title="Manobra de Mingazzini — MMSS e MMII"
            slug="mingazzini"
            themeKey="mingazzini"
            Instructions={Instructions}
            Results={Results}
            exportImage={async (q, assinaturaPacienteUrl) => {
                const { exportQuestionnaireToJPG } = await import('@/Utils/exportMotorManeuver');
                await exportQuestionnaireToJPG(q, 'mingazzini', 'questionario_mingazzini', q.nome_completo, assinaturaPacienteUrl);
            }}
        />
    );
}
