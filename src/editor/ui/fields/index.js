/**
 * <Field field value onChange />: picks the renderer for `field.type`.
 * Content types: text, textarea, richtext, select, toggle, number, url,
 * image, icon, color, link, repeater. Style-only types: dimension, box,
 * font (a global font token).
 */
import { TextField } from './TextField';
import { TextareaField } from './TextareaField';
import { RichInlineField } from './RichInlineField';
import { SelectField } from './SelectField';
import { ToggleField } from './ToggleField';
import { NumberField } from './NumberField';
import { UrlField } from './UrlField';
import { ImageField } from './ImageField';
import { IconField } from './IconField';
import { ColorField } from './ColorField';
import { SidesField } from './SidesField';
import { OverlayField } from './OverlayField';
import { PercentField } from './PercentField';
import { LinkField } from './LinkField';
import { DimensionField } from './DimensionField';
import { BoxField } from './BoxField';
import { ChooseField } from './ChooseField';
import { LayersField } from './LayersField';
import { FontField } from './FontField';
import { WidgetField } from './WidgetField';
import { StrokeField } from './StrokeField';
import { createRepeaterField } from './RepeaterField';

export const FIELD_TYPES = Object.freeze( {
	text: TextField,
	textarea: TextareaField,
	richtext: RichInlineField,
	select: SelectField,
	toggle: ToggleField,
	number: NumberField,
	url: UrlField,
	image: ImageField,
	icon: IconField,
	color: ColorField,
	link: LinkField,
	dimension: DimensionField,
	sides: SidesField,
	overlay: OverlayField,
	percent: PercentField,
	box: BoxField,
	choose: ChooseField,
	layers: LayersField,
	font: FontField,
	widget: WidgetField,
	stroke: StrokeField,
} );

export function Field( props ) {
	const type = props.field && props.field.type;
	if ( type === 'repeater' ) {
		return <RepeaterField { ...props } />;
	}
	const Component = Object.prototype.hasOwnProperty.call( FIELD_TYPES, type ) ? FIELD_TYPES[ type ] : TextField;
	return <Component { ...props } />;
}

// Item fields of a repeater render through Field (repeaters do not nest).
const RepeaterField = createRepeaterField( Field );
export { RepeaterField };

export default Field;
