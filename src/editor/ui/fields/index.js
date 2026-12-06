/**
 * <Field field value onChange />: picks the renderer for `field.type`.
 * Content types: text, textarea, richtext, select, toggle, number, url,
 * image, icon, color, link, repeater. Style-only types: dimension, box,
 * font (a global font token).
 */
import { TextField } from './TextField';
import { TextareaField } from './TextareaField';
import { RichTextField } from './RichTextField';
import { SelectField } from './SelectField';
import { ToggleField } from './ToggleField';
import { NumberField } from './NumberField';
import { UrlField } from './UrlField';
import { ImageField } from './ImageField';
import { IconField } from './IconField';
import { ColorField } from './ColorField';
import { LinkField } from './LinkField';
import { DimensionField } from './DimensionField';
import { BoxField } from './BoxField';
import { FontField } from './FontField';
import { WidgetField } from './WidgetField';
import { createRepeaterField } from './RepeaterField';

export const FIELD_TYPES = Object.freeze( {
	text: TextField,
	textarea: TextareaField,
	richtext: RichTextField,
	select: SelectField,
	toggle: ToggleField,
	number: NumberField,
	url: UrlField,
	image: ImageField,
	icon: IconField,
	color: ColorField,
	link: LinkField,
	dimension: DimensionField,
	box: BoxField,
	font: FontField,
	widget: WidgetField,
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
