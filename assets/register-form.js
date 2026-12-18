import { Component } from '@theme/component';

const CUSTOMER_CREATE_MUTATION = `
  mutation customerCreate($input: CustomerCreateInput!) {
    customerCreate(input: $input) {
      customer {
        id
      }
      customerUserErrors {
        code
        field
        message
      }
    }
  }
`;

class RegisterFormComponent extends Component {
  requiredRefs = ['form', 'fields', 'submitText', 'message'];

  #isSubmitting = false;

  async handleSubmit(event) {
    event.preventDefault();
    if (this.#isSubmitting) return;

    const formData = new FormData(this.refs.form);

    this.#lock();
    this.#hideMessage();

    try {
      const errors = await this.#createCustomer({
        firstName: String(formData.get('first_name') ?? ''),
        lastName: String(formData.get('last_name') ?? ''),
        email: String(formData.get('email') ?? ''),
        password: String(formData.get('password') ?? ''),
      });

      if (errors.length > 0) {
        this.#showMessage('error', errors.join(' '));
      } else {
        this.refs.form.reset();
        this.#showMessage('success', this.dataset.successMessage ?? '');
      }
    } catch (error) {
      console.error('[register-form]', error);
      this.#showMessage('error', this.dataset.errorMessage ?? '');
    } finally {
      this.#unlock();
    }
  }

  async #createCustomer(input) {
    const response = await fetch(this.dataset.endpoint ?? '', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Storefront-Access-Token': this.dataset.accessToken ?? '',
      },
      body: JSON.stringify({ query: CUSTOMER_CREATE_MUTATION, variables: { input } }),
    });

    if (!response.ok) throw new Error(`Storefront API responded with ${response.status}`);

    const { data, errors } = await response.json();

    if (errors?.length || !data?.customerCreate) {
      throw new Error(errors?.map(({ message }) => message).join(', ') ?? 'No data');
    }

    return data.customerCreate.customerUserErrors.map(({ message }) => message);
  }

  #lock() {
    this.#isSubmitting = true;
    this.refs.fields.disabled = true;
    this.refs.form.setAttribute('aria-busy', 'true');
    this.refs.submitText.textContent = this.dataset.loadingText ?? '';
  }

  #unlock() {
    this.#isSubmitting = false;
    this.refs.fields.disabled = false;
    this.refs.form.removeAttribute('aria-busy');
    this.refs.submitText.textContent = this.dataset.submitText ?? '';
  }

  #showMessage(type, text) {
    const { message } = this.refs;
    message.dataset.type = type;
    message.textContent = text;
  }

  #hideMessage() {
    const { message } = this.refs;
    delete message.dataset.type;
    message.textContent = '';
  }
}

if (!customElements.get('register-form-component')) {
  customElements.define('register-form-component', RegisterFormComponent);
}
