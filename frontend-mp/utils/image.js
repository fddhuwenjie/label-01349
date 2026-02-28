// 1x1 透明 PNG base64（极小体积），触发 image 组件显示 CSS background fallback
const PLACEHOLDER = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVQI12NgAAIABQABNjN9GQAAAAlwSFlzAAAWJQAAFiUBSVIk8AAAAA0lEQVQI12P4z8BQDwAEgAF/QualzQAAAABJRU5ErkJggg=='

function onImgError(e) {
  const { field } = e.currentTarget.dataset
  if (field) {
    this.setData({ [field]: PLACEHOLDER })
  }
}

module.exports = { PLACEHOLDER, onImgError }
