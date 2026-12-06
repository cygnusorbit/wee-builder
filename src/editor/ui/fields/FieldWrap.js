/**
 * Label + control + help for one panel field. `indicator` (optional) is shown
 * beside the label (the responsive device icon of style fields).
 */
export function FieldWrap( { id, label, help, indicator, children, className = '' } ) {
	return (
		<div className={ 'wee-field' + ( className ? ' ' + className : '' ) }>
			{ label ? (
				<label className="wee-field__label" htmlFor={ id }>
					<span>{ label }</span>
					{ indicator || null }
				</label>
			) : null }
			<div className="wee-field__control">{ children }</div>
			{ help ? <p className="wee-field__help">{ help }</p> : null }
		</div>
	);
}

export default FieldWrap;
