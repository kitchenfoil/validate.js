/*!
 * validate.js 1.0.0-kitchenfoil
 *
 * kitchenfoil-maintained fork of validate.js.
 * Modernised for current JavaScript tooling and hardened around object-key
 * handling, keypath traversal, and regex-based validation limits.
 *
 * Based on the original validate.js project.
 */
(function(exports, module, define) {

  'use strict';

  /**
   * Returns true when a key could mutate an object's prototype chain.
   *
   * These keys are blocked when copying, traversing, or grouping object data
   * to reduce the risk of prototype pollution from untrusted validation input.
   *
   * @param {*} key
   * @returns {boolean}
   */
  const isUnsafeKey = (key) => key === '__proto__' || key === 'constructor' || key === 'prototype';

  /**
   * Validates a set of attributes against a constraints object.
   *
   * This is the main synchronous validation entry point. It normalizes options,
   * runs the configured validators, rejects promise-based validation results,
   * and converts the raw validator output into the requested error format.
   *
   * @param {Object|HTMLElement|jQuery} attributes
   * @param {Object} constraints
   * @param {Object} [options]
   * @returns {Object|Array|undefined}
   * @throws {Error} If a validator returns a promise in synchronous mode.
   */
  const validate = function(attributes, constraints, options) {

    options = v.extend({}, v.options, options);

    const results = v.runValidations(attributes, constraints, options);

    if (results.some((r) => v.isPromise(r.error))) {
      throw new Error('Use validate.async if you want support for promises');
    }
    return validate.processValidationResults(results, options);
  };

  const v = validate;

  /**
   * Copies own enumerable properties from one or more source objects onto a target.
   *
   * Unsafe keys are skipped to avoid assigning prototype-polluting properties
   * such as `__proto__`, `constructor`, or `prototype`.
   *
   * @param {Object|Function} obj
   * @param {...Object} sources
   * @returns {Object|Function}
   */
  v.extend = function(obj, ...sources) {

    sources.forEach((source) => {
      if (!source) {
        return;
      }

      Object.keys(source).forEach((attr) => {
        if (isUnsafeKey(attr)) {
          return;
        }

        obj[attr] = source[attr];
      });
    });

    return obj;
  };

  v.extend(validate, {

    version: {
      major: 1,
      minor: 0,
      patch: 0,
      metadata: 'development',
      /**
       * Converts the version object into a semver-style string.
       *
       * Metadata is appended using the semver build metadata separator.
       *
       * @returns {string}
       */
      toString() {
        const version = `${this.major}.${this.minor}.${this.patch}`;

        return v.isEmpty(this.metadata) ? version : `${version}+${this.metadata}`;
      }
    },

    Promise,

    EMPTY_STRING_REGEXP: /^\s*$/,

    /**
     * Checks whether a value is a finite JavaScript number.
     *
     * @param {*} value
     * @returns {boolean}
     */
    isNumber(value) {
      return typeof value === 'number' && !Number.isNaN(value);
    },

    /**
     * Checks whether a value is a function.
     *
     * @param {*} value
     * @returns {boolean}
     */
    isFunction(value) {
      return typeof value === 'function';
    },

    /**
     * Checks whether a value is an integer.
     *
     * @param {*} value
     * @returns {boolean}
     */
    isInteger(value) {
      return Number.isInteger(value);
    },

    /**
     * Checks whether a value is a boolean.
     *
     * @param {*} value
     * @returns {boolean}
     */
    isBoolean(value) {
      return typeof value === 'boolean';
    },

    /**
     * Checks whether a value behaves like an object.
     *
     * Functions are treated as objects to preserve validate.js compatibility
     * with older helper behaviour.
     *
     * @param {*} value
     * @returns {boolean}
     */
    isObject(value) {
      return value !== null && (typeof value === 'object' || typeof value === 'function');
    },

    /**
     * Checks whether a value is a plain object.
     *
     * This excludes arrays, functions, dates, DOM nodes, and other object-like
     * values that should not be treated as validation configuration hashes.
     *
     * @param {*} value
     * @returns {boolean}
     */
    isPlainObject(value) {
      return Object.prototype.toString.call(value) === '[object Object]';
    },

    /**
     * Checks whether a value is a Date object.
     *
     * @param {*} value
     * @returns {boolean}
     */
    isDate(value) {
      return Object.prototype.toString.call(value) === '[object Date]';
    },

    /**
     * Checks whether a value is neither null nor undefined.
     *
     * @param {*} value
     * @returns {boolean}
     */
    isDefined(value) {
      return value !== null && value !== undefined;
    },

    /**
     * Checks whether a value looks like a promise.
     *
     * Any object with a callable `then` property is treated as promise-like.
     *
     * @param {*} value
     * @returns {boolean}
     */
    isPromise(value) {
      return value !== null && value !== undefined && v.isFunction(value.then);
    },

    /**
     * Checks whether a value appears to be a jQuery collection.
     *
     * @param {*} value
     * @returns {boolean}
     */
    isJqueryElement(value) {
      return value && v.isString(value.jquery);
    },

    /**
     * Checks whether a value is a DOM element or the document object.
     *
     * This is used to decide whether validation should collect form values
     * before running constraints.
     *
     * @param {*} value
     * @returns {boolean}
     */
    isDomElement(value) {
      if (!value) {
        return false;
      }

      if (typeof document !== 'undefined' && value === document) {
        return true;
      }

      if (typeof HTMLElement === 'undefined') {
        return false;
      }

      return value instanceof HTMLElement;
    },

    /**
     * Checks whether a value should be considered empty by validators.
     *
     * Empty values include null, undefined, whitespace-only strings, empty
     * arrays, and objects with no own enumerable keys. Dates and functions are
     * deliberately treated as non-empty.
     *
     * @param {*} value
     * @returns {boolean}
     */
    isEmpty(value) {

      if (!v.isDefined(value)) {
        return true;
      }

      if (v.isFunction(value)) {
        return false;
      }

      if (v.isString(value)) {
        return v.EMPTY_STRING_REGEXP.test(value);
      }

      if (v.isArray(value)) {
        return value.length === 0;
      }

      if (v.isDate(value)) {
        return false;
      }

      if (v.isObject(value)) {
        return Object.keys(value).length === 0;
      }

      return false;
    },

    /**
     * Checks whether a value is a string.
     *
     * @param {*} value
     * @returns {boolean}
     */
    isString(value) {
      return typeof value === 'string';
    },

    /**
     * Checks whether a value is an array.
     *
     * @param {*} value
     * @returns {boolean}
     */
    isArray(value) {
      return Array.isArray(value);
    },

    /**
     * Checks whether a value is a hash-like object.
     *
     * A hash is an object that is not an array and not a function.
     *
     * @param {*} value
     * @returns {boolean}
     */
    isHash(value) {
      return v.isObject(value) && !v.isArray(value) && !v.isFunction(value);
    },

    /**
     * Exposes the unsafe-key check for internal helpers and custom integrations.
     *
     * @param {*} key
     * @returns {boolean}
     */
    isUnsafeKey,

    /**
     * Checks whether an object directly owns a property.
     *
     * This avoids inherited-property lookups when reading validation options,
     * formatter names, validator names, and user-supplied data.
     *
     * @param {Object} obj
     * @param {string} key
     * @returns {boolean}
     */
    isOwnProperty(obj, key) {
      return Object.prototype.hasOwnProperty.call(obj, key);
    },

    /**
     * Runs all validators defined in the constraints object.
     *
     * Attributes may be a plain object, a DOM form, or a jQuery form collection.
     * Form elements are converted into an attributes object before validation.
     *
     * Constraint and validator option values may be functions. When they are,
     * they are resolved with the current value, attribute name, full attributes
     * object, global options, and constraints object.
     *
     * Unsafe attribute and validator names are rejected to reduce prototype
     * pollution risk.
     *
     * @param {Object|HTMLElement|jQuery} attributes
     * @param {Object} constraints
     * @param {Object} options
     * @returns {Array<Object>}
     * @throws {Error} If an unsafe key or unknown validator is encountered.
     */
    runValidations(attributes, constraints, options) {
      const results = [];

      if (v.isDomElement(attributes) || v.isJqueryElement(attributes)) {
        attributes = v.collectFormValues(attributes);
      }

      if (!v.isPlainObject(constraints)) {
        return results;
      }

      Object.keys(constraints).forEach((attr) => {
        if (v.isUnsafeKey(attr)) {
          throw new Error(`Unsafe attribute name ${attr}`);
        }

        const value = v.getDeepObjectValue(attributes, attr);

        const validators = v.result(
          constraints[attr],
          value,
          attributes,
          attr,
          options,
          constraints
        );

        if (!v.isPlainObject(validators)) {
          return;
        }

        Object.keys(validators).forEach((validatorName) => {
          if (v.isUnsafeKey(validatorName)) {
            throw new Error(`Unsafe validator name ${validatorName}`);
          }

          const validator = v.validators[validatorName];

          if (!validator) {
            throw new Error(v.format('Unknown validator %{name}', {
              name: validatorName
            }));
          }

          const validatorOptions = v.result(
            validators[validatorName],
            value,
            attributes,
            attr,
            options,
            constraints
          );

          if (!validatorOptions) {
            return;
          }

          results.push({
            attribute: attr,
            value,
            validator: validatorName,
            globalOptions: options,
            attributes,
            options: validatorOptions,
            error: validator.call(
              validator,
              value,
              validatorOptions,
              attr,
              attributes,
              options
            )
          });
        });
      });

      return results;
    },

    /**
     * Converts raw validator results into the configured output format.
     *
     * The raw errors are pruned, expanded, converted into user-facing messages,
     * and then passed through one of the registered formatters.
     *
     * @param {Array<Object>} errors
     * @param {Object} options
     * @returns {Object|Array|undefined}
     * @throws {Error} If the requested formatter does not exist.
     */
    processValidationResults(errors, options) {

      errors = v.pruneEmptyErrors(errors, options);
      errors = v.expandMultipleErrors(errors, options);
      errors = v.convertErrorMessages(errors, options);

      const format = options.format || 'grouped';

      if (v.isOwnProperty(v.formatters, format) && v.isFunction(v.formatters[format])) {
        errors = v.formatters[format](errors);
      } else {
        throw new Error(v.format('Unknown format %{format}', options));
      }

      return v.isEmpty(errors) ? undefined : errors;
    },

    /**
     * Validates a single value against a constraints object.
     *
     * This is a convenience wrapper around the main validate function. It
     * validates the supplied value using an internal attribute named `single`
     * and always returns flat, non-full error messages.
     *
     * @param {*} value
     * @param {Object} constraints
     * @param {Object} [options]
     * @returns {Array|undefined}
     */
    single(value, constraints, options) {
      const singleOptions = v.extend({}, v.single.options, options, {
        format: 'flat',
        fullMessages: false
      });
      return v({single: value}, {single: constraints}, singleOptions);
    },

    /**
     * Resolves a value that may be a function.
     *
     * If the supplied value is a function, it is called with the additional
     * arguments and its return value is used. Otherwise the value is returned
     * unchanged.
     *
     * @param {*} value
     * @param {...*} args
     * @returns {*}
     */
    result(value, ...args) {
      return v.isFunction(value) ? value.apply(null, args) : value;
    },

    /**
     * Replaces `%{key}` placeholders in a string with values from an object.
     *
     * Escaped placeholders, written as `%%{key}`, are returned as literal
     * `%{key}` text. Replacement values are only read from direct object
     * properties and unsafe keys are ignored.
     *
     * Missing or unsafe replacement values are rendered as the string
     * `undefined` to preserve validate.js compatibility.
     *
     * @param {*} str
     * @param {Object} [values]
     * @returns {*}
     */
    format: v.extend(function(str, values) {

      if (!v.isString(str)) {
        return str;
      }

      values = values || {};

      return str.replace(v.format.FORMAT_REGEXP, (match, escape, key) => {
        if (escape === '%') {
          return '%{' + key + '}';
        }

        if (v.isUnsafeKey(key) || !v.isOwnProperty(values, key)) {
          return 'undefined';
        }

        return String(values[key]);
      });
    }, {
      /**
       * Matches validate.js placeholder tokens such as `%{value}`.
       *
       * The first capture group detects escaped placeholders and the second
       * capture group contains the placeholder key.
       *
       * @type {RegExp}
       */
      FORMAT_REGEXP: /(%?)%\{([^}]+)}/g
    }),

    /**
     * Converts a value into a readable label for error messages.
     *
     * Strings are normalized by replacing separators, removing escape
     * backslashes, splitting camelCase words, and lower-casing the result.
     * Arrays are prettified recursively. Objects are stringified without
     * calling custom `toString` methods, falling back safely for circular
     * structures.
     *
     * @param {*} value
     * @returns {string}
     */
    prettify(value) {
      if (v.isNumber(value)) {

        if ((value * 100) % 1 === 0) {
          return '' + value;
        }

        return (Math.round(value * 100) / 100).toFixed(2);
      }

      if (v.isArray(value)) {
        return value.map((item) => {
          return v.prettify(item);
        }).join(', ');
      }

      if (v.isDate(value)) {
        return value.toString();
      }

      if (v.isFunction(value)) {
        return '';
      }

      if (v.isObject(value)) {
        try {
          return JSON.stringify(value);
        } catch (e) {
          return Object.prototype.toString.call(value);
        }
      }

      value = '' + value;

      return value.replace(/(\S)\.(\S)/g, '$1 $2').replace(/\\+/g, '').replace(/[_-]/g, ' ').replace(/([a-z])([A-Z])/g, (match, first, second) => {
        return '' + first + ' ' + second.toLowerCase();
      }).toLowerCase();
    },

    /**
     * Converts a value into a string for use in formatted error messages.
     *
     * A custom `prettify` function can be supplied through the options object.
     *
     * @param {*} value
     * @param {Object} [options]
     * @returns {string}
     */
    stringifyValue(value, options) {
      const prettify = options && options.prettify || v.prettify;
      return prettify(value);
    },

    /**
     * Checks whether an array contains a value or an object owns a key.
     *
     * Object checks only consider direct own properties. Inherited properties
     * are ignored to avoid prototype-chain lookups.
     *
     * @param {Array|Object} obj
     * @param {*} value
     * @returns {boolean}
     */
    contains(obj, value) {

      if (!v.isDefined(obj)) {
        return false;
      }

      if (v.isArray(obj)) {
        return obj.indexOf(value) !== -1;
      }

      if (!v.isObject(obj)) {
        return false;
      }

      return v.isOwnProperty(obj, value);
    },

    /**
     * Returns an array with duplicate values removed.
     *
     * Non-array values are returned unchanged.
     *
     * @param {*} array
     * @returns {*}
     */
    unique(array) {
      if (!v.isArray(array)) {
        return array;
      }

      return array.filter((el, index, array) => {
        return array.indexOf(el) === index;
      });
    },

    /**
     * Walks each segment in a dot-separated keypath.
     *
     * Dots can be escaped with a backslash to allow literal dots in attribute
     * names. Each segment is checked before traversal so unsafe keys cannot be
     * used to access or create prototype-chain properties.
     *
     * The callback receives the current object, the current key, and whether
     * the key is the final segment.
     *
     * @param {*} obj
     * @param {string} keypath
     * @param {Function} callback
     * @returns {*}
     * @throws {Error} If the keypath contains an unsafe segment.
     */
    forEachKeyInKeypath(obj, keypath, callback) {
      if (!v.isString(keypath)) {
        return undefined;
      }

      let key = '';
      let escape = false;

      for (let i = 0; i < keypath.length; ++i) {
        switch (keypath[i]) {
          case '.':
            if (escape) {
              escape = false;
              key += '.';
            } else {
              if (v.isUnsafeKey(key)) {
                throw new Error(`Unsafe keypath segment ${key}`);
              }

              obj = callback(obj, key, false);
              key = '';
            }
            break;

          case '\\':
            if (escape) {
              escape = false;
              key += '\\';
            } else {
              escape = true;
            }
            break;

          default:
            escape = false;
            key += keypath[i];
            break;
        }
      }

      if (v.isUnsafeKey(key)) {
        throw new Error(`Unsafe keypath segment ${key}`);
      }

      return callback(obj, key, true);
    },

    /**
     * Reads a nested value from an object using a dot-separated keypath.
     *
     * Only direct own properties are read. Missing keys, non-object parents,
     * invalid keypaths, or unsafe keypath segments return undefined or throw
     * before unsafe traversal can occur.
     *
     * @param {*} obj
     * @param {string} keypath
     * @returns {*}
     */
    getDeepObjectValue(obj, keypath) {
      if (!v.isObject(obj)) {
        return undefined;
      }

      return v.forEachKeyInKeypath(obj, keypath, function(obj, key) {
        if (!v.isObject(obj)) {
          return undefined;
        }

        if (!v.isOwnProperty(obj, key)) {
          return undefined;
        }

        return obj[key];
      });
    },

    /**
     * Collects named form input, textarea, and select values into an object.
     *
     * jQuery form collections are unwrapped before reading. Form controls with
     * `data-ignored` are skipped. Periods in field names are escaped so they
     * can be treated as literal attribute names rather than keypaths.
     *
     * Empty strings are converted to null by default, unless `nullify` is false.
     * String values can also be trimmed by passing `trim: true`.
     *
     * @param {HTMLFormElement|jQuery} form
     * @param {Object} [options]
     * @returns {Object}
     */
    collectFormValues(form, options) {

      const values = {};

      if (v.isJqueryElement(form)) {
        form = form[0];
      }

      if (!form) {
        return values;
      }

      options = options || {};

      const inputs = form.querySelectorAll('input[name], textarea[name]');

      for (let i = 0; i < inputs.length; ++i) {

        const input = inputs.item(i);

        if (v.isDefined(input.getAttribute('data-ignored'))) {
          continue;
        }

        const name = input.name.replace(/\./g, '\\\\.');

        if (v.isUnsafeKey(name)) {
          continue;
        }

        let value = v.sanitizeFormValue(input.value, options);

        if (input.type === 'number') {
          if (!v.isDefined(value) || value === '') {
            value = null;
          } else {
            const numberValue = Number(value);
            value = Number.isFinite(numberValue) ? numberValue : null;
          }
        } else if (input.type === 'checkbox') {
          if (input.attributes.value) {
            if (!input.checked) {
              value = v.isDefined(values[name]) ? values[name] : null;
            }
          } else {
            value = input.checked;
          }
        } else if (input.type === 'radio') {
          if (!input.checked) {
            value = v.isDefined(values[name]) ? values[name] : null;
          }
        }
        values[name] = value;
      }

      const selects = form.querySelectorAll('select[name]');

      for (let i = 0; i < selects.length; ++i) {

        const input = selects.item(i);

        if (v.isDefined(input.getAttribute('data-ignored'))) {
          continue;
        }

        const name = input.name.replace(/\./g, '\\\\.');

        if (v.isUnsafeKey(name)) {
          continue;
        }

        let value;

        if (input.multiple) {

          value = [];

          for (let j = 0; j < input.options.length; ++j) {
            const option = input.options[j];

            if (option && option.selected) {
              value.push(v.sanitizeFormValue(option.value, options));
            }
          }
        } else {

          const selected = input.options[input.selectedIndex];
          const selectedValue = selected ? selected.value : '';

          value = v.sanitizeFormValue(selectedValue, options);
        }

        values[name] = value;
      }

      return values;
    },

    /**
     * Normalizes a raw form control value.
     *
     * Values can be trimmed and empty strings can be converted to null based on
     * the supplied collection options.
     *
     * @param {*} value
     * @param {Object} options
     * @returns {*}
     */
    sanitizeFormValue(value, options) {
      if (options.trim && v.isString(value)) {
        value = value.trim();
      }

      return options.nullify !== false && value === '' ? null : value;
    },

    /**
     * Capitalizes the first character of a string.
     *
     * Non-string values are returned unchanged.
     *
     * @param {*} str
     * @returns {*}
     */
    capitalize(str) {
      return v.isString(str) ? str[0].toUpperCase() + str.slice(1) : str;
    },

    /**
     * Removes validation results that do not contain an error.
     *
     * Empty errors include null, undefined, empty strings, and empty arrays.
     *
     * @param {Array<Object>} errors
     * @returns {Array<Object>}
     */
    pruneEmptyErrors(errors) {
      return errors.filter((error) => {
        return !v.isEmpty(error.error);
      });
    },

    /**
     * Expands validation results that contain multiple error messages.
     *
     * A result with an array of messages is converted into one result per
     * message while preserving the rest of the validation metadata.
     *
     * @param {Array<Object>} errors
     * @returns {Array<Object>}
     */
    expandMultipleErrors(errors) {
      const errorArray = [];

      errors.forEach((error) => {
        // Removes errors without a message
        if (v.isArray(error.error)) {
          error.error.forEach((msg) => {
            errorArray.push(v.extend({}, error, {error: msg}));
          });
        } else {
          errorArray.push(error);
        }
      });
      return errorArray;
    },

    /**
     * Converts raw validator errors into display-ready messages.
     *
     * String messages are optionally prefixed with a prettified attribute name,
     * unless the message starts with `^`. Escaped carets are restored after the
     * prefix decision is made. `%{value}` placeholders are replaced with the
     * stringified value.
     *
     * Non-string errors are preserved unchanged.
     *
     * @param {Array<Object>} errors
     * @param {Object} [options]
     * @returns {Array<Object>}
     */
    convertErrorMessages(errors, options) {
      options = options || {};

      const errorMessages = [];
      const prettify = options.prettify || v.prettify;

      errors.forEach((errorInfo) => {
        let error = v.result(errorInfo.error, errorInfo.value, errorInfo.attribute, errorInfo.options, errorInfo.attributes, errorInfo.globalOptions);

        if (!v.isString(error)) {
          errorMessages.push(errorInfo);
          return;
        }

        if (error[0] === '^') {
          error = error.slice(1);
        } else if (options.fullMessages !== false) {
          const attribute = !v.isUnsafeKey(errorInfo.attribute) ? prettify(errorInfo.attribute) : '';
          error = attribute ? v.capitalize(attribute) + ' ' + error : error;
        }
        error = error.replace(/\\\^/g, '^');
        error = v.format(error, {
          value: v.stringifyValue(errorInfo.value, options)
        });
        errorMessages.push(v.extend({}, errorInfo, {error: error}));
      });

      return errorMessages;
    },

    /**
     * Groups validation errors by attribute name.
     *
     * Unsafe attribute names are rejected before they can be used as object
     * keys.
     *
     * @param {Array<Object>} errors
     * @returns {Object}
     * @throws {Error} If an error contains an unsafe attribute name.
     */
    groupErrorsByAttribute(errors) {

      const attributeErrors = {};

      errors.forEach((error) => {

        if (v.isUnsafeKey(error.attribute)) {
          throw new Error(`Unsafe attribute name ${error.attribute}`);
        }

        const list = attributeErrors[error.attribute];

        if (list) {
          list.push(error);
        } else {
          attributeErrors[error.attribute] = [error];
        }
      });

      return attributeErrors;
    },

    /**
     * Flattens detailed validation results into a unique array of messages.
     *
     * @param {Array<Object>} errors
     * @returns {Array}
     */
    flattenErrorsToArray(errors) {
      return v.unique(errors.map((error) => {
        return error.error;
      }));
    },

    /**
     * Removes attributes that are not present in a whitelist or constraints object.
     *
     * The whitelist is first converted into a nested object structure using the
     * same escaped keypath rules as validation. Attributes are copied before
     * pruning so the original input object is not modified.
     *
     * Unsafe keys are rejected or removed to avoid prototype-polluting writes.
     *
     * @param {Object} attributes
     * @param {Object} whitelist
     * @returns {Object}
     */
    cleanAttributes(attributes, whitelist) {

      // Builds the nested whitelist structure one keypath segment at a time.
      function whitelistCreator(obj, key, last) {
        if (v.isUnsafeKey(key)) {
          throw new Error(`Unsafe keypath segment ${key}`);
        }

        if (v.isObject(obj[key])) {
          return obj[key];
        }

        return (obj[key] = last ? true : {});
      }

      // Converts flat keypath constraints into a nested whitelist object.
      function buildObjectWhitelist(whitelist) {
        const objectWhitelist = {};

        Object.keys(whitelist).forEach(function(attr) {
          if (v.isUnsafeKey(attr)) {
            throw new Error(`Unsafe attribute name ${attr}`);
          }

          if (!whitelist[attr]) {
            return;
          }

          v.forEachKeyInKeypath(objectWhitelist, attr, whitelistCreator);
        });

        return objectWhitelist;
      }

      // Recursively copies whitelisted attributes and removes everything else.
      function cleanRecursive(attributes, whitelist) {

        if (!v.isObject(attributes)) {
          return attributes;
        }

        const cleanedAttributes = v.extend({}, attributes);

        Object.keys(attributes).forEach(function(attribute) {
          if (v.isUnsafeKey(attribute)) {
            delete cleanedAttributes[attribute];
            return;
          }

          const whitelistAttribute = whitelist[attribute];

          if (v.isObject(whitelistAttribute)) {
            cleanedAttributes[attribute] = cleanRecursive(cleanedAttributes[attribute], whitelistAttribute);
          } else if (!whitelistAttribute) {
            delete cleanedAttributes[attribute];
          }
        });

        return cleanedAttributes;
      }

      if (!v.isPlainObject(whitelist) || !v.isObject(attributes)) {
        return {};
      }

      whitelist = buildObjectWhitelist(whitelist);
      return cleanRecursive(attributes, whitelist);
    },

    /**
     * Exposes the validate function for CommonJS, AMD, or browser globals.
     *
     * CommonJS receives both `module.exports = validate` and
     * `exports.validate = validate`. Browser usage exposes `root.validate`.
     * AMD registration is only attempted when a compatible `define.amd`
     * function is present.
     *
     * @param {Function} validate
     * @param {Object} root
     * @param {Object|null} exports
     * @param {Object|null} module
     * @param {Function|null} define
     * @returns {void}
     */
    exposeModule(validate, root, exports, module, define) {
      if (exports) {
        if (module && module.exports) {
          exports = module.exports = validate;
        }
        exports.validate = validate;
      } else {
        root.validate = validate;
        if (validate.isFunction(define) && define.amd) {
          define([], () => validate);
        }
      }
    },

    /**
     * Writes a validate.js warning to the console when available.
     *
     * @param {*} msg
     * @returns {void}
     */
    warn(msg) {
      if (typeof console !== 'undefined' && console.warn) {
        console.warn(`[validate.js] ${msg}`);
      }
    },

    /**
     * Writes a validate.js error message to the console when available.
     *
     * @param {*} msg
     * @returns {void}
     */
    error(msg) {
      if (typeof console !== 'undefined' && console.error) {
        console.error(`[validate.js] ${msg}`);
      }
    },

    /**
     * Runs validations with support for promise-returning validators.
     *
     * Attributes are cleaned by default before validation. The returned promise
     * resolves with the cleaned attributes when validation succeeds and rejects
     * with wrapped validation errors when validation fails.
     *
     * @param {Object|HTMLElement|jQuery} attributes
     * @param {Object} constraints
     * @param {Object} [options]
     * @returns {Promise}
     */
    async(attributes, constraints, options) {
      options = v.extend({}, v.async.options, options);

      const WrapErrors = options.wrapErrors || function(errors) {
        return errors;
      };

      if (options.cleanAttributes !== false) {
        attributes = v.cleanAttributes(attributes, constraints);
      }

      const results = v.runValidations(attributes, constraints, options);

      return new v.Promise((resolve, reject) => {
        v.waitForResults(results).then(() => {
          const errors = v.processValidationResults(results, options);

          if (errors) {
            reject(new WrapErrors(errors, options, attributes, constraints));
          } else {
            resolve(attributes);
          }
        }, reject);
      });
    },

    /**
     * Waits for all promise-based validation results to settle.
     *
     * The results array is modified in place. Each promise result is replaced
     * with the resolved validation error value, or null when no error is
     * returned.
     *
     * @param {Array} results
     * @returns {Promise}
     */
    waitForResults(results) {
      return results.reduce((memo, result) => {
        if (!v.isPromise(result.error)) {
          return memo;
        }

        return memo.then(() => {
          return result.error.then((error) => {
            result.error = error || null;
          });
        });
      }, new v.Promise((resolve) => {
        resolve();
      }));
    }
  });

  // ============================================================
  // validators
  // ============================================================

  validate.validators = {
    /**
     * Validates that a value is present.
     *
     * By default only null and undefined are considered missing. When
     * `allowEmpty` is false, empty strings, empty arrays, and empty objects are
     * also rejected.
     *
     * @param {*} value
     * @param {Object|boolean} options
     * @returns {string|undefined}
     */
    presence(value, options) {
      options = v.extend({}, this.options, options);
      const isMissing = options.allowEmpty !== false ? !v.isDefined(value) : v.isEmpty(value);
      if (isMissing) {
        return options.message || this.message || 'cannot be blank';
      }
    },
    /**
     * Validates the length of a value.
     *
     * The value may be transformed through a tokenizer before length checks are
     * applied. Supports exact, minimum, and maximum length constraints.
     *
     * @param {*} value
     * @param {Object} options
     * @returns {Array|string|undefined}
     */
    length(value, options) {

      if (!v.isDefined(value)) {
        return;
      }

      options = v.extend({}, this.options, options);

      const is = options.is;
      const maximum = options.maximum;
      const minimum = options.minimum;
      const tokenizer = options.tokenizer || function(val) {
        return val;
      };
      const errors = [];
      let err;

      value = tokenizer(value);

      const length = value.length;

      if (!v.isNumber(length)) {
        return options.message || this.notValid || 'has an incorrect length';
      }

      if (v.isNumber(is) && length !== is) {
        err = options.wrongLength || this.wrongLength || 'is the wrong length (should be %{count} characters)';
        errors.push(v.format(err, {count: is}));
      }

      if (v.isNumber(minimum) && length < minimum) {
        err = options.tooShort || this.tooShort || 'is too short (minimum is %{count} characters)';
        errors.push(v.format(err, {count: minimum}));
      }

      if (v.isNumber(maximum) && length > maximum) {
        err = options.tooLong || this.tooLong || 'is too long (maximum is %{count} characters)';
        errors.push(v.format(err, {count: maximum}));
      }

      if (errors.length > 0) {
        return options.message || errors;
      }
    },
    /**
     * Validates that a value is numeric and optionally satisfies numeric bounds.
     *
     * String values are converted to numbers unless `noStrings` is true. In
     * strict mode, string values must first match a simple numeric pattern.
     * Supports integer-only checks, comparisons, divisibility, odd, and even
     * constraints.
     *
     * @param {*} value
     * @param {Object} options
     * @param {string} attribute
     * @param {Object} attributes
     * @param {Object} globalOptions
     * @returns {Array|string|undefined}
     */
    numericality(value, options, attribute, attributes, globalOptions) {

      if (!v.isDefined(value)) {
        return;
      }

      options = v.extend({}, this.options, options);

      const errors = [];
      const checks = {
        greaterThan(value, count) {
          return value > count;
        },
        greaterThanOrEqualTo(value, count) {
          return value >= count;
        },
        equalTo(value, count) {
          return value === count;
        },
        lessThan(value, count) {
          return value < count;
        },
        lessThanOrEqualTo(value, count) {
          return value <= count;
        },
        divisibleBy(value, count) {
          return value % count === 0;
        }
      };

      const prettify = options.prettify || (globalOptions && globalOptions.prettify) || v.prettify;

      // Strict will check that it is a valid looking number
      if (v.isString(value) && options.strict) {
        let pattern = '^-?(0|[1-9]\\d*)';

        if (!options.onlyInteger) {
          pattern += '(\\.\\d+)?';
        }

        pattern += '$';

        if (!(new RegExp(pattern).test(value))) {
          return options.message || options.notValid || this.notValid || this.message || 'must be a valid number';
        }
      }

      if (options.noStrings !== true && v.isString(value) && !v.isEmpty(value)) {
        value = +value;
      }

      if (!v.isNumber(value)) {
        return options.message || options.notValid || this.notValid || this.message || 'is not a number';
      }

      if (options.onlyInteger && !v.isInteger(value)) {
        return options.message || options.notInteger || this.notInteger || this.message || 'must be an integer';
      }

      Object.keys(checks).forEach((name) => {
        const count = options[name];

        if (v.isNumber(count) && !checks[name](value, count)) {
          const key = 'not' + v.capitalize(name);
          const message = options[key] || this[key] || this.message || 'must be %{type} %{count}';

          errors.push(v.format(message, {
            count,
            type: prettify(name)
          }));
        }
      });

      if (options.odd && value % 2 !== 1) {
        errors.push(options.notOdd || this.notOdd || this.message || 'must be odd');
      }

      if (options.even && value % 2 !== 0) {
        errors.push(options.notEven || this.notEven || this.message || 'must be even');
      }

      if (errors.length) {
        return options.message || errors;
      }
    },
    /**
     * Validates a date or datetime value using configured parse and format hooks.
     *
     * The validator itself does not parse dates directly. Consumers must provide
     * `parse` and `format` functions. Supports earliest/latest bounds and a
     * date-only mode used by the date validator.
     *
     * @param {*} value
     * @param {Object} options
     * @returns {Array|string|undefined}
     * @throws {Error} If parse or format hooks are not configured.
     */
    datetime: v.extend(function(value, options) {
      if (!v.isFunction(this.parse) || !v.isFunction(this.format)) {
        throw new Error('Both the parse and format functions need to be set to use the datetime/date validator');
      }

      if (!v.isDefined(value)) {
        return;
      }

      options = v.extend({}, this.options, options);

      const errors = [];
      const originalValue = value;

      const earliest = options.earliest ?
        this.parse(options.earliest, options) :
        NaN;

      const latest = options.latest ?
        this.parse(options.latest, options) :
        NaN;

      value = this.parse(value, options);

      if (Number.isNaN(value) || (options.dateOnly && value % 86400000 !== 0)) {
        const error = options.notValid ||
          options.message ||
          this.notValid ||
          'must be a valid date';

        return v.format(error, {value: originalValue});
      }

      if (!Number.isNaN(earliest) && value < earliest) {
        const error = options.tooEarly ||
          options.message ||
          this.tooEarly ||
          'must be no earlier than %{date}';

        errors.push(v.format(error, {
          value: this.format(value, options),
          date: this.format(earliest, options)
        }));
      }

      if (!Number.isNaN(latest) && value > latest) {
        const error = options.tooLate ||
          options.message ||
          this.tooLate ||
          'must be no later than %{date}';

        errors.push(v.format(error, {
          date: this.format(latest, options),
          value: this.format(value, options)
        }));
      }

      if (errors.length) {
        return v.unique(errors);
      }
    }, {
      /**
       * Converts an input value into a comparable timestamp.
       *
       * Must be supplied by the consumer before using the datetime validator.
       *
       * @type {Function|null}
       */
      parse: null,
      /**
       * Converts a parsed timestamp into a display value for error messages.
       *
       * Must be supplied by the consumer before using the datetime validator.
       *
       * @type {Function|null}
       */
      format: null
    }),
    /**
     * Validates a date-only value.
     *
     * This delegates to the datetime validator with `dateOnly` enabled.
     *
     * @param {*} value
     * @param {Object} options
     * @returns {Array|string|undefined}
     */
    date(value, options) {
      options = v.extend({}, options, {dateOnly: true});
      return v.validators.datetime.call(v.validators.datetime, value, options);
    },
    /**
     * Validates a value against a regular expression pattern.
     *
     * The pattern may be supplied directly as a RegExp, as a string, or inside
     * an options object. String patterns are compiled after validating the
     * supplied flags. Stateful `g` and `y` flags are stripped before execution.
     *
     * Input length is capped before the regex is run to reduce ReDoS risk from
     * expensive custom patterns.
     *
     * @param {*} value
     * @param {Object|string|RegExp} options
     * @returns {string|undefined}
     * @throws {Error} If no pattern is supplied or the pattern/flags are invalid.
     */
    format: v.extend(function(value, options) {

      if (v.isString(options) || (options instanceof RegExp)) {
        options = {pattern: options};
      }

      options = v.extend({}, this.options, options);

      const maximumInputLength = options.maximumInputLength || this.maximumInputLength;
      const message = options.message || this.message || 'is invalid';
      let pattern = options.pattern;
      let match;
      let flags;

      if (!v.isDefined(value)) {
        return;
      }

      if (!v.isString(value)) {
        return message;
      }

      if (!pattern) {
        throw new Error('The format validator requires a pattern');
      }

      if (value.length > maximumInputLength) {
        return message;
      }

      if (v.isString(pattern)) {

        flags = options.flags || '';

        // noinspection SpellCheckingInspection
        if (!/^[gimsuy]*$/.test(flags)) {
          throw new Error('Invalid regular expression flags');
        }

        flags = flags.replace(/[gy]/g, '');
        pattern = new RegExp(pattern, flags);
      } else if (pattern instanceof RegExp) {
        pattern = new RegExp(pattern.source, pattern.flags.replace(/[gy]/g, ''));
      } else {
        throw new Error('The format validator pattern must be a string or RegExp');
      }

      match = pattern.exec(value);

      if (!match || match[0].length !== value.length) {
        return message;
      }
    }, {
      /**
       * Maximum string length accepted before running the format regex.
       *
       * @type {number}
       */
      maximumInputLength: 10000
    }),
    /**
     * Validates that a value exists within an allowed collection.
     *
     * Arrays are checked by value. Objects are checked by direct own property
     * name through `contains`, avoiding inherited-property lookup.
     *
     * @param {*} value
     * @param {Object|Array} options
     * @returns {string|undefined}
     */
    inclusion(value, options) {

      if (!v.isDefined(value)) {
        return;
      }

      if (v.isArray(options)) {
        options = {within: options};
      }

      options = v.extend({}, this.options, options);

      if (v.contains(options.within, value)) {
        return;
      }

      const message = options.message || this.message || '^%{value} is not included in the list';

      return v.format(message, {value: value});
    },
    /**
     * Validates that a value does not exist within a restricted collection.
     *
     * Arrays are checked by value. Objects are checked by direct own property
     * name. When the restricted object contains a string for the matching key,
     * that string is used as the display value in the error message.
     *
     * @param {*} value
     * @param {Object|Array} options
     * @returns {string|undefined}
     */
    exclusion(value, options) {

      if (!v.isDefined(value)) {
        return;
      }

      if (v.isArray(options)) {
        options = {within: options};
      }

      options = v.extend({}, this.options, options);

      if (!v.contains(options.within, value)) {
        return;
      }

      const message = options.message || this.message || '^%{value} is restricted';

      if (v.isObject(options.within) && v.isOwnProperty(options.within, value) && v.isString(options.within[value])) {
        value = options.within[value];
      }

      return v.format(message, {value: value});
    },
    /**
     * Validates an email address using the built-in email pattern.
     *
     * Input length is capped before the regex is run to reduce ReDoS exposure
     * and to reflect the practical maximum length of an email address.
     *
     * @param {*} value
     * @param {Object} options
     * @returns {string|undefined}
     */
    email: v.extend(function(value, options) {

      options = v.extend({}, this.options, options);

      const maximumInputLength = options.maximumInputLength || this.maximumInputLength;
      const message = options.message || this.message || 'is not a valid email';

      if (!v.isDefined(value)) {
        return;
      }

      if (!v.isString(value)) {
        return message;
      }

      if (value.length > maximumInputLength) {
        return message;
      }

      if (!this.PATTERN.exec(value)) {
        return message;
      }
    }, {
      /**
       * Maximum string length accepted before running the email regex.
       *
       * @type {number}
       */
      maximumInputLength: 254,
      /**
       * Built-in email validation pattern.
       *
       * The input length guard above should run before this pattern is executed.
       *
       * @type {RegExp}
       */
      PATTERN: /^(?:[a-z0-9!#$%&'*+\/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+\/=?^_`{|}~-]+)*|"(?:[\x01-\x08\x0b\x0c\x0e-\x1f\x21\x23-\x5b\x5d-\x7f]|\\[\x01-\x09\x0b\x0c\x0e-\x7f])*")@(?:(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?|\[(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?|[a-z0-9-]*[a-z0-9]:(?:[\x01-\x08\x0b\x0c\x0e-\x1f\x21-\x5a\x53-\x7f]|\\[\x01-\x09\x0b\x0c\x0e-\x7f])+)])$/i
    }),
    /**
     * Validates that a value is equal to another attribute value.
     *
     * The comparison target is read using a keypath. The configured comparator
     * receives both values and may override the default strict equality check.
     *
     * @param {*} value
     * @param {Object|string} options
     * @param {string} attribute
     * @param {Object} attributes
     * @param {Object} globalOptions
     * @returns {string|undefined}
     * @throws {Error} If the target attribute option is missing or invalid.
     */
    equality(value, options, attribute, attributes, globalOptions) {

      if (!v.isDefined(value)) {
        return;
      }

      if (v.isString(options)) {
        options = {attribute: options};
      }

      options = v.extend({}, this.options, options);

      const message = options.message || this.message || 'is not equal to %{attribute}';

      if (v.isEmpty(options.attribute) || !v.isString(options.attribute)) {
        throw new Error('The attribute must be a non empty string');
      }

      const otherValue = v.getDeepObjectValue(attributes, options.attribute);
      const comparator = options.comparator || function(v1, v2) {
        return v1 === v2;
      };
      const prettify = options.prettify || (globalOptions && globalOptions.prettify) || v.prettify;

      if (!comparator(value, otherValue, options, attribute, attributes)) {
        return v.format(message, {attribute: prettify(options.attribute)});
      }
    },
    /**
     * Validates a URL using the configured schemes and URL options.
     *
     * The URL is trimmed and length-checked before the regex is constructed and
     * executed. Custom schemes are escaped before being inserted into the regex
     * to avoid regex injection. The length guard reduces ReDoS exposure from the
     * complex URL pattern.
     *
     * @param {*} value
     * @param {Object} options
     * @returns {string|undefined}
     * @throws {Error} If schemes is not an array.
     */
    url: v.extend(function(value, options) {
      if (!v.isDefined(value)) {
        return;
      }

      options = v.extend({}, this.options, options);

      const message = options.message || this.message || 'is not a valid url';
      const maximumInputLength = options.maximumInputLength || this.maximumInputLength;

      let schemes = options.schemes || this.schemes || ['http', 'https'];
      const allowLocal = options.allowLocal || this.allowLocal || false;
      const allowDataUrl = options.allowDataUrl || this.allowDataUrl || false;

      if (!v.isString(value)) {
        return message;
      }

      value = value.trim();

      if (value.length > maximumInputLength) {
        return message;
      }

      if (!v.isArray(schemes)) {
        throw new Error('URL schemes must be an array');
      }

      schemes = schemes.map((scheme) => {
        return String(scheme).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      });

      let regex =
        '^' +
        '(?:(?:' + schemes.join('|') + ')://)' +
        '(?:\\S+(?::\\S*)?@)?' +
        '(?:';

      // noinspection SpellCheckingInspection
      let tld = '(?:\\.(?:[a-z\\u00a1-\\uffff]{2,}))';

      if (allowLocal) {
        tld += '?';
      } else {
        regex +=
          '(?!(?:10|127)(?:\\.\\d{1,3}){3})' +
          '(?!(?:169\\.254|192\\.168)(?:\\.\\d{1,3}){2})' +
          '(?!172\\.(?:1[6-9]|2\\d|3[0-1])(?:\\.\\d{1,3}){2})';
      }

      regex +=
        '(?:[1-9]\\d?|1\\d\\d|2[01]\\d|22[0-3])' +
        '(?:\\.(?:1?\\d{1,2}|2[0-4]\\d|25[0-5])){2}' +
        '(?:\\.(?:[1-9]\\d?|1\\d\\d|2[0-4]\\d|25[0-4]))' +
        '|' +
        '(?:(?:[a-z\\u00a1-\\uffff0-9]-*)*[a-z\\u00a1-\\uffff0-9]+)' +
        '(?:\\.(?:[a-z\\u00a1-\\uffff0-9]-*)*[a-z\\u00a1-\\uffff0-9]+)*' +
        tld +
        ')' +
        '(?::\\d{2,5})?' +
        '(?:[/?#]\\S*)?' +
        '$';

      if (allowDataUrl) {
        const mediaType = '\\w+\\/[-+.\\w]+(?:;[\\w=]+)*';
        const urlChar = '[A-Za-z0-9-_.!~\\*\'();\\/?:@&=+$,%]*';
        const dataUrl = 'data:(?:' + mediaType + ')?(?:;base64)?,' + urlChar;
        regex = '(?:' + regex + ')|(?:^' + dataUrl + '$)';
      }

      const pattern = new RegExp(regex, 'i');

      if (!pattern.test(value)) {
        return message;
      }
    }, {
      /**
       * Maximum string length accepted before running the URL regex.
       *
       * @type {number}
       */
      maximumInputLength: 2048
    }),
    /**
     * Validates that a value matches a named or custom type.
     *
     * A type can be the name of a built-in check or a custom function. String
     * type names are resolved using direct own-property lookup only, and unsafe
     * names are rejected before lookup.
     *
     * @param {*} value
     * @param {Object|string|Function} originalOptions
     * @param {string} attribute
     * @param {Object} attributes
     * @param {Object} globalOptions
     * @returns {string|undefined}
     * @throws {Error} If no type is supplied or the type cannot be resolved.
     */
    type: v.extend(function(value, originalOptions, attribute, attributes, globalOptions) {
      if (v.isString(originalOptions)) {
        originalOptions = {type: originalOptions};
      }

      if (!v.isDefined(value)) {
        return;
      }

      const options = v.extend({}, this.options, originalOptions);
      const type = options.type;

      if (!v.isDefined(type)) {
        throw new Error('No type was specified');
      }

      if (v.isString(type) && v.isUnsafeKey(type)) {
        throw new Error(`Unsafe type name ${type}`);
      }

      let check;

      if (v.isFunction(type)) {
        check = type;
      } else if (v.isOwnProperty(this.types, type)) {
        check = this.types[type];
      }

      if (!v.isFunction(check)) {
        throw new Error(`validate.validators.type.types.${type} must be a function.`);
      }

      if (!check(value, options, attribute, attributes, globalOptions)) {
        const typeMessage = !v.isFunction(type) && v.isOwnProperty(this.messages, type) ?
          this.messages[type] :
          undefined;

        let message = originalOptions.message || typeMessage || this.message || options.message || (v.isFunction(type) ? 'must be of the correct type' : 'must be of type %{type}');

        if (v.isFunction(message)) {
          message = message(value, originalOptions, attribute, attributes, globalOptions);
        }

        return v.format(message, {
          attribute: v.prettify(attribute),
          type: type
        });
      }
    }, {
      /**
       * Built-in type checks.
       *
       * Custom type functions can also be supplied directly through the
       * constraint options.
       *
       * @type {Object<string, Function>}
       */
      types: {
        object(value) {
          return v.isObject(value) && !v.isArray(value);
        },
        array: v.isArray,
        integer: v.isInteger,
        number: v.isNumber,
        string: v.isString,
        date: v.isDate,
        boolean: v.isBoolean
      },
      /**
       * Optional type-specific error messages.
       *
       * Keys are looked up with direct own-property checks.
       *
       * @type {Object<string, string|Function>}
       */
      messages: {}
    })
  };

  // ============================================================
  // formatters
  // ============================================================

  /**
   * Output formatters for processed validation errors.
   *
   * Formatters receive the fully converted validation error objects and return
   * the public error shape requested through `options.format`.
   */
  validate.formatters = {
    /**
     * Returns the detailed validation result objects unchanged.
     *
     * @param {Array<Object>} errors
     * @returns {Array<Object>}
     */
    detailed(errors) {
      return errors;
    },
    /**
     * Returns a unique flat array of error messages.
     *
     * @type {Function}
     */
    flat: v.flattenErrorsToArray,
    /**
     * Groups error messages by attribute name.
     *
     * @param {Array} errors
     * @returns {Object}
     */
    grouped(errors) {
      errors = v.groupErrorsByAttribute(errors);

      Object.keys(errors).forEach((attr) => {
        errors[attr] = v.flattenErrorsToArray(errors[attr]);
      });

      return errors;
    },
    /**
     * Groups failing validator names by attribute name.
     *
     * Each attribute receives a sorted array of validator names that failed.
     *
     * @param {Array} errors
     * @returns {Object}
     */
    constraint(errors) {
      errors = v.groupErrorsByAttribute(errors);

      Object.keys(errors).forEach((attr) => {
        errors[attr] = errors[attr].map((result) => {
          return result.validator;
        }).sort();
      });

      return errors;
    }
  };

  /**
   * Expose the library in the current runtime environment.
   */
  validate.exposeModule(validate, this, exports, module, define);
}).call(this,
  typeof exports !== 'undefined' ? exports : null,
  typeof module !== 'undefined' ? module : null,
  typeof define !== 'undefined' ? define : null
);
