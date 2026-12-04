import { definitions } from '../MotorManeuvers/definitions';
import { ManeuverInstructions } from '../MotorManeuvers/Fields';
import { ManeuverResultsDisplay } from '@/Components/Questionnaires/ResultsDisplay';
export { default as PatientDetails } from '../MotorManeuvers/PatientDetails';
export function Instructions() { return <ManeuverInstructions definition={definitions.finger_tapping} />; }
export function Results(props) { return <ManeuverResultsDisplay {...props} definition={definitions.finger_tapping} />; }
