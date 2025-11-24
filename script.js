AFRAME.registerComponent('projectile', {
    schema: {
        speed: { default: 30 }
    },
    init: function () {
        this.hasHit = false;
        this.velocity = new THREE.Vector3();
        this.startTime = Date.now();
        
        // Obter direção da câmera
        const camera = document.querySelector('[camera]');
        if (camera && camera.object3D) {
            const direction = new THREE.Vector3(0, 0, -1);
            direction.applyQuaternion(camera.object3D.quaternion);
            this.velocity.copy(direction).multiplyScalar(this.data.speed);
        }
    },
    tick: function (time, timeDelta) {
        if (this.hasHit) return;
        
        const delta = timeDelta / 1000;
        if (delta > 0.2 || delta <= 0) return;
        
        // Mover o projétil
        const movement = this.velocity.clone().multiplyScalar(delta);
        this.el.object3D.position.add(movement);
        
        // Fazer apontar na direção do movimento
        const direction = this.velocity.clone().normalize();
        this.el.object3D.lookAt(
            this.el.object3D.position.x + direction.x,
            this.el.object3D.position.y + direction.y,
            this.el.object3D.position.z + direction.z
        );
        
        // Verificar colisão
        this.checkCollision();
        
        // Remover após 5 segundos
        if (Date.now() - this.startTime > 5000) {
            if (this.el.parentNode) {
                this.el.parentNode.removeChild(this.el);
            }
        }
    },
    checkCollision: function() {
        const raycaster = new THREE.Raycaster();
        const pos = this.el.object3D.position;
        const direction = this.velocity.clone().normalize();
        
        raycaster.set(pos, direction);
        raycaster.far = 1;
        
        const targets = document.querySelectorAll('.target-set');
        
        for (let i = 0; i < targets.length; i++) {
            const target = targets[i];
            if (!target.object3D) continue;
            
            const intersects = raycaster.intersectObject(target.object3D, true);
            if (intersects.length > 0 && !this.hasHit) {
                this.handleHit(target, intersects[0]);
                break;
            }
        }
    },
    handleHit: function(targetEl, intersection) {
        if (this.hasHit) return;
        this.hasHit = true;
        
        console.log('Projectile hit the target!', targetEl.id);
        
        let points = 100;
        const hitEl = intersection.object.el;
        if (hitEl) {
            const radius = hitEl.getAttribute('radius');
            if (radius) {
                if (radius >= 0.5) points = 10;
                else if (radius >= 0.4) points = 25;
                else if (radius >= 0.3) points = 50;
                else if (radius >= 0.2) points = 75;
                else points = 100;
            }
        }
        
        this.el.sceneEl.emit('hit-target', { 
            points: points,
            targetId: targetEl.id,
            position: this.el.getAttribute('position')
        });
        
        this.createHitEffect();
        
        // Parar movimento
        this.velocity.set(0, 0, 0);
        
        setTimeout(() => {
            if (this.el && this.el.parentNode) {
                this.el.parentNode.removeChild(this.el);
            }
        }, 3000);
    },
    createHitEffect: function() {
        const hitSphere = document.createElement('a-sphere');
        const pos = this.el.object3D.position;
        hitSphere.setAttribute('position', `${pos.x} ${pos.y} ${pos.z}`);
        hitSphere.setAttribute('radius', '0.3');
        hitSphere.setAttribute('color', '#FFD700');
        hitSphere.setAttribute('opacity', '0.7');
        hitSphere.setAttribute('animation', {
            property: 'scale',
            from: '0.5 0.5 0.5',
            to: '2 2 2',
            dur: 500,
            easing: 'easeOutQuad'
        });
        hitSphere.setAttribute('animation__fade', {
            property: 'opacity',
            from: '0.7',
            to: '0',
            dur: 500,
            easing: 'easeOutQuad'
        });
        this.el.sceneEl.appendChild(hitSphere);
        
        setTimeout(() => {
            if (hitSphere.parentNode) {
                hitSphere.parentNode.removeChild(hitSphere);
            }
        }, 600);
    }
});

document.addEventListener('DOMContentLoaded', () => {
    const scene = document.querySelector('a-scene');
    const player = document.getElementById('player');
    const arrowHand = document.getElementById('arrow-hand');
    const arrowsContainer = document.getElementById('arrows');
    const scoreText = document.getElementById('score');
    const comboText = document.getElementById('combo');
    let score = 0;
    let combo = 0;
    let lastHitTime = 0;
    let canShoot = true;
    let totalShots = 0;
    let totalHits = 0;

    // Função para atirar projétil
    const shootArrow = () => {
        if (!canShoot) return;
        
        canShoot = false;
        totalShots++;
        
        // Animação de recuo do arco e flecha
        arrowHand.setAttribute('visible', 'false');
        
        const bow = document.getElementById('bow');
        bow.setAttribute('animation__shoot', {
            property: 'position',
            from: '0.5 -0.5 -1',
            to: '0.45 -0.45 -0.95',
            dur: 200,
            easing: 'easeOutQuad',
            loop: false
        });
        
        setTimeout(() => {
            bow.setAttribute('animation__back', {
                property: 'position',
                to: '0.5 -0.5 -1',
                dur: 400,
                easing: 'easeInOutQuad',
                loop: false
            });
        }, 200);
        
        // Criar projétil visual
        const projectile = document.createElement('a-entity');
        const camera = player.components.camera.camera;
        const worldPosition = new THREE.Vector3();

        // Posição inicial na frente da câmera
        camera.getWorldPosition(worldPosition);
        const direction = new THREE.Vector3(0, 0, -0.5);
        direction.applyQuaternion(camera.quaternion);
        worldPosition.add(direction);

        projectile.setAttribute('position', worldPosition);
        
        // Criar corpo do projétil (cilindro alongado)
        projectile.setAttribute('geometry', {
            primitive: 'cylinder',
            radius: 0.01,
            height: 0.3
        });
        projectile.setAttribute('material', {
            color: '#8B4513',
            metalness: 0.6,
            roughness: 0.4
        });
        
        // Adicionar ponta (cone)
        const tip = document.createElement('a-cone');
        tip.setAttribute('position', '0 0.15 0');
        tip.setAttribute('radius-bottom', '0.015');
        tip.setAttribute('radius-top', '0.001');
        tip.setAttribute('height', '0.1');
        tip.setAttribute('color', '#696969');
        projectile.appendChild(tip);
        
        projectile.setAttribute('projectile', 'speed: 30');
        arrowsContainer.appendChild(projectile);
        
        // Som de disparo simulado com vibração visual
        const crosshair = document.getElementById('crosshair');
        crosshair.setAttribute('animation', {
            property: 'scale',
            to: '1.5 1.5 1.5',
            dur: 100,
            easing: 'easeOutQuad',
            loop: false
        });
        setTimeout(() => {
            crosshair.setAttribute('scale', '1 1 1');
        }, 100);
        
        // Cooldown de tiro
        setTimeout(() => {
            canShoot = true;
            arrowHand.setAttribute('visible', 'true');
        }, 800);
    };
    
    // Eventos de clique e VR
    scene.addEventListener('click', shootArrow);
    window.addEventListener('triggerdown', shootArrow);
    window.addEventListener('gripdown', shootArrow);
    window.addEventListener('abuttondown', shootArrow);
    window.addEventListener('bbuttondown', shootArrow);
    window.addEventListener('xbuttondown', shootArrow);
    window.addEventListener('ybuttondown', shootArrow);

    // Atualizar pontuação
    scene.addEventListener('hit-target', (e) => {
        totalHits++;
        const currentTime = Date.now();
        const points = e.detail.points;
        
        // Sistema de combo (acertar em menos de 3 segundos)
        if (currentTime - lastHitTime < 3000) {
            combo++;
        } else {
            combo = 1;
        }
        lastHitTime = currentTime;
        
        // Bônus de combo
        const comboBonus = combo > 1 ? Math.floor(points * 0.5 * combo) : 0;
        const totalPoints = points + comboBonus;
        
        score += totalPoints;
        scoreText.setAttribute('value', `PONTOS: ${score}`);
        
        // Mostrar combo
        if (combo > 1) {
            comboText.setAttribute('value', `COMBO x${combo}! +${totalPoints}`);
            comboText.setAttribute('animation', {
                property: 'scale',
                from: '1.5 1.5 1.5',
                to: '1 1 1',
                dur: 300,
                easing: 'easeOutElastic'
            });
            
            setTimeout(() => {
                comboText.setAttribute('value', '');
            }, 2000);
        } else {
            comboText.setAttribute('value', `+${totalPoints}`);
            setTimeout(() => {
                comboText.setAttribute('value', '');
            }, 1500);
        }
        
        // Efeito de hit no alvo
        const targetId = e.detail.targetId;
        if (targetId) {
            const target = document.getElementById(targetId);
            if (target) {
                target.setAttribute('animation', {
                    property: 'rotation',
                    to: `${target.getAttribute('rotation').x} ${target.getAttribute('rotation').y + 2} ${target.getAttribute('rotation').z}`,
                    dur: 200,
                    easing: 'easeInOutQuad'
                });
            }
        }
        
        // Calcular precisão
        const accuracy = Math.round((totalHits / totalShots) * 100);
        console.log(`Precisão: ${accuracy}% (${totalHits}/${totalShots})`);
    });
    
    // Instruções iniciais
    setTimeout(() => {
        comboText.setAttribute('value', 'JOYSTICK: ANDAR | GATILHO: ATIRAR');
        comboText.setAttribute('color', '#00FF00');
        setTimeout(() => {
            comboText.setAttribute('value', '');
        }, 4000);
    }, 1000);
});
