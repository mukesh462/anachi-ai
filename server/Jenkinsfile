pipeline {
    agent any

    environment {
        APP_NAME   = 'anachi-ai'
        DOCKER_NET = 'anachi-net'
        IMAGE_TAG  = "anachi-ai:${BUILD_NUMBER}"
    }

    stages {
        stage('Checkout') {
            steps {
                git branch: 'main',
                    credentialsId: 'git',
                    url: 'https://github.com/mukesh462/anachi-ai.git'
            }
        }

        stage('Build Docker Image') {
            steps {
                dir('server') {
                    sh 'docker build -t "$IMAGE_TAG" .'
                }
            }
        }

        stage('Deploy Container') {
            steps {
                withCredentials([file(credentialsId: 'anachi-ai-env', variable: 'ENV_FILE')]) {
                    sh '''
                        docker network create "$DOCKER_NET" || true
                        docker rm -f "$APP_NAME" || true
                        docker run -d --name "$APP_NAME" \
                            --network "$DOCKER_NET" \
                            --restart unless-stopped \
                            -p 5000:5000 \
                            --env-file "$ENV_FILE" \
                            "$IMAGE_TAG"
                    '''
                }
            }
        }

        stage('Database Sync & Seed') {
            steps {
                sh '''
                    sleep 5
                    # Swap mariadb:// -> mysql:// only for Prisma CLI db push
                    docker exec "$APP_NAME" sh -c 'DATABASE_URL="${DATABASE_URL/mariadb:\\/\\//mysql:\\/\\/}" npx prisma db push'
                    # Run seed.js with the container's original mariadb:// URL
                    docker exec "$APP_NAME" node prisma/seed.js
                '''
            }
        }
    }

    post {
        success {
            echo "Deployment succeeded! ${APP_NAME} (${IMAGE_TAG}) is running on port 5000."
        }
        failure {
            echo "Pipeline failed. Check the stage logs above."
        }
    }
}
