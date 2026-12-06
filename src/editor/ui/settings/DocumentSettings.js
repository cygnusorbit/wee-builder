/**
 * Add-on settings of the document (config.documentSettings), shown in the
 * Settings tab while no element is selected. Changes are saved on their own
 * (POST /document-settings/<id>, 600 ms after the last change), not with the
 * page: they are not part of the undo history.
 */
import { __ } from '@wordpress/i18n';
import { useEffect, useRef, useState } from '@wordpress/element';
import { useApi, useConfig } from '../../store/context';
import { Field } from '../fields';

export function DocumentSettings( { delay = 600 } ) {
	const config = useConfig();
	const api = useApi();
	const settings = config.documentSettings;
	const [ values, setValues ] = useState( settings ? settings.values : {} );
	const [ status, setStatus ] = useState( 'idle' );
	const timer = useRef( null );
	const latest = useRef( values );
	latest.current = values;

	useEffect( () => () => clearTimeout( timer.current ), [] );

	if ( ! settings ) {
		return null;
	}

	const save = () => {
		setStatus( 'saving' );
		Promise.resolve( api.saveDocumentSettings( config.postId, latest.current ) ).then(
			() => setStatus( 'saved' ),
			() => setStatus( 'error' )
		);
	};

	const change = ( key, value ) => {
		const next = { ...latest.current, [ key ]: value };
		latest.current = next;
		setValues( next );
		setStatus( 'dirty' );
		clearTimeout( timer.current );
		timer.current = setTimeout( save, delay );
	};

	const label = { dirty: '', saving: __( 'Saving…', 'wee-builder' ), saved: __( 'Saved', 'wee-builder' ), error: __( 'Could not save', 'wee-builder' ), idle: '' }[ status ];

	return (
		<section className="wee-doc-settings">
			{ settings.title ? <h3 className="wee-section__title">{ settings.title }</h3> : null }
			{ settings.fields.map( ( field ) => (
				<Field key={ field.key } field={ field } value={ values[ field.key ] } onChange={ ( v ) => change( field.key, v ) } />
			) ) }
			<p className={ 'wee-doc-settings__status' + ( status === 'error' ? ' is-error' : '' ) } role="status">
				{ label }
			</p>
		</section>
	);
}

export default DocumentSettings;
