(function () {
  const script = document.currentScript as HTMLScriptElement;
  if (!script) {
    console.error('Testimonial widget: Script element not found');
    return;
  }

  const key = script.getAttribute('data-key');
  if (!key) {
    console.error('Testimonial widget: Missing data-key attribute');
    return;
  }
  
  // Add styles for the form
  const styles = document.createElement('style');
  styles.textContent = `
    .testimonial-widget-form {
      max-width: 400px;
      margin: 1rem 0;
      font-family: system-ui, -apple-system, sans-serif;
    }
    .testimonial-widget-form input,
    .testimonial-widget-form textarea {
      display: block;
      width: 100%;
      margin-bottom: 1rem;
      padding: 0.5rem;
      border: 1px solid #ddd;
      border-radius: 4px;
      box-sizing: border-box;
    }
    .testimonial-widget-form textarea {
      min-height: 100px;
      resize: vertical;
    }
    .testimonial-widget-form button {
      background: #0070f3;
      color: white;
      border: none;
      padding: 0.5rem 1rem;
      border-radius: 4px;
      cursor: pointer;
    }
    .testimonial-widget-form button:hover {
      background: #0051cc;
    }
  `;
  
  const form = document.createElement('form');
  form.className = 'testimonial-widget-form';
  form.innerHTML = `
    <input name="authorName" placeholder="Your name" required />
    <textarea name="text" placeholder="Your testimonial" required></textarea>
    <button type="submit">Submit Testimonial</button>
  `;

  form.onsubmit = async (e) => {
    e.preventDefault();
    const submitButton = form.querySelector('button');
    if (!submitButton) return;
    
    submitButton.disabled = true;
    
    try {
      const fd = new FormData(form);
      const response = await fetch(`/api/widgets/${encodeURIComponent(key)}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: fd.get('authorName'),
          text: fd.get('text')
        })
      });

      if (!response.ok) {
        throw new Error('Failed to submit testimonial');
      }

      // Clear form on success
      form.reset();
      alert('Thank you for your testimonial! It will be reviewed shortly.');
    } catch (error) {
      alert('Sorry, there was an error submitting your testimonial. Please try again.');
    } finally {
      submitButton.disabled = false;
    }
  };

  // Check for valid parent node before inserting
  if (script.parentNode) {
    script.parentNode.insertBefore(styles, script);
    script.parentNode.insertBefore(form, script);
  } else {
    console.error('Testimonial widget: Cannot find parent node to insert form');
  }
})();